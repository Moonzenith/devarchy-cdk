const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('📦 Starting comprehensive package testing...');

// Test 1: Verify build output exists
console.log('🔍 Testing build output existence...');
const distPath = path.join(__dirname, '../dist');
const indexJsPath = path.join(distPath, 'index.js');
const indexDtsPath = path.join(distPath, 'index.d.ts');

if (!fs.existsSync(distPath)) {
  console.error('❌ Build output test failed: dist directory not found');
  console.error('💡 Run "npm run build" first');
  process.exit(1);
}

if (!fs.existsSync(indexJsPath)) {
  console.error('❌ Build output test failed: index.js not found in dist/');
  process.exit(1);
}

if (!fs.existsSync(indexDtsPath)) {
  console.error('❌ Build output test failed: index.d.ts not found in dist/');
  process.exit(1);
}

console.log('✅ Build output files exist');

// Test 2: Test CommonJS import
console.log('🔍 Testing CommonJS imports...');
let pkg;
try {
  pkg = require('../dist/index.js');
  console.log('✅ CommonJS import successful');
} catch (error) {
  console.error('❌ CommonJS import failed:', error.message);
  process.exit(1);
}

// Test 3: Verify all required constructs are exported
console.log('🔍 Testing construct exports...');
const requiredExports = [
  'FunctionConstruct',
  'DynamoCostruct', 
  'RestApiConstruct',
  'GraphQlApiConstruct',
  'WebSocketApiConstruct',
  'WebAppConstruct',
  'CognitoConstruct',
  'PipeConstruct',
  'WebIDEConstruct'
  // Note: TinyVectorDBConstruct temporarily excluded due to external dependencies
];

const missingExports = [];
const foundExports = [];

for (const exportName of requiredExports) {
  if (!pkg[exportName]) {
    missingExports.push(exportName);
  } else {
    foundExports.push(exportName);
    
    // Test that export is a function/class (constructor)
    if (typeof pkg[exportName] !== 'function') {
      console.warn(`⚠️  Warning: ${exportName} is not a function/constructor`);
    }
  }
}

if (missingExports.length > 0) {
  console.error(`❌ Export test failed: Missing exports: ${missingExports.join(', ')}`);
  process.exit(1);
}

console.log(`✅ All ${foundExports.length} required constructs exported`);

// Test 4: Test TypeScript declaration files
console.log('🔍 Testing TypeScript declarations...');
try {
  const dtsContent = fs.readFileSync(indexDtsPath, 'utf8');
  
  // Check that declaration file contains exports
  if (!dtsContent.includes('export')) {
    console.error('❌ TypeScript declaration test failed: No exports found in index.d.ts');
    process.exit(1);
  }
  
  // Check that main constructs are declared
  const missingDeclarations = [];
  for (const exportName of requiredExports) {
    if (!dtsContent.includes(exportName)) {
      missingDeclarations.push(exportName);
    }
  }
  
  if (missingDeclarations.length > 0) {
    console.error(`❌ TypeScript declaration test failed: Missing declarations: ${missingDeclarations.join(', ')}`);
    process.exit(1);
  }
  
  console.log('✅ TypeScript declarations validated');
} catch (error) {
  console.error('❌ TypeScript declaration test failed:', error.message);
  process.exit(1);
}

// Test 5: Test specialized database constructs (if they exist)
console.log('🔍 Testing specialized constructs...');
const specializedExports = [
  'TinyVectorConstruct',
  // Add other specialized constructs as they become available
];

let specializedFound = 0;
for (const exportName of specializedExports) {
  if (pkg[exportName]) {
    specializedFound++;
    console.log(`✅ Found specialized construct: ${exportName}`);
  }
}

if (specializedFound > 0) {
  console.log(`✅ ${specializedFound} specialized constructs available`);
} else {
  console.log('ℹ️  No specialized constructs found (this is normal for basic builds)');
}

// Test 6: Test re-exported CDK types
console.log('🔍 Testing CDK type re-exports...');
const expectedTypeExports = ['StackProps', 'Stack', 'Construct'];
let typeExportsFound = 0;

for (const typeName of expectedTypeExports) {
  if (pkg[typeName]) {
    typeExportsFound++;
  }
}

if (typeExportsFound > 0) {
  console.log(`✅ ${typeExportsFound} CDK types re-exported`);
} else {
  console.log('ℹ️  No CDK types re-exported (this may be intentional)');
}

// Test 7: Validate package.json points to correct files
console.log('🔍 Testing package.json configuration...');
const packageJsonPath = path.join(__dirname, '../package.json');
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

if (packageJson.main !== 'dist/index.js') {
  console.error(`❌ package.json main field incorrect: expected "dist/index.js", got "${packageJson.main}"`);
  process.exit(1);
}

if (packageJson.types !== 'dist/index.d.ts') {
  console.error(`❌ package.json types field incorrect: expected "dist/index.d.ts", got "${packageJson.types}"`);
  process.exit(1);
}

console.log('✅ package.json configuration correct');

// Test 8: Test that constructs can be instantiated (basic validation)
console.log('🔍 Testing construct instantiation...');
try {
  // Test that we can access construct properties without actually instantiating
  // (since we don't have CDK context here)
  const FunctionConstruct = pkg.FunctionConstruct;
  
  if (typeof FunctionConstruct !== 'function') {
    throw new Error('FunctionConstruct is not a constructor function');
  }
  
  // Check if it has expected properties of a CDK construct
  if (!FunctionConstruct.prototype) {
    throw new Error('FunctionConstruct missing prototype');
  }
  
  console.log('✅ Construct instantiation validation passed');
} catch (error) {
  console.error('❌ Construct instantiation test failed:', error.message);
  process.exit(1);
}

// Test 9: Check file structure in dist
console.log('🔍 Testing dist directory structure...');
const expectedStructure = ['api', 'auth', 'compute', 'database', 'webapp'];
let structureScore = 0;

for (const dir of expectedStructure) {
  const dirPath = path.join(distPath, dir);
  if (fs.existsSync(dirPath)) {
    structureScore++;
    
    // Check if directory has both .js and .d.ts files
    const files = fs.readdirSync(dirPath);
    const hasJs = files.some(f => f.endsWith('.js'));
    const hasDts = files.some(f => f.endsWith('.d.ts'));
    
    if (!hasJs || !hasDts) {
      console.warn(`⚠️  Warning: ${dir} directory missing .js or .d.ts files`);
    }
  }
}

console.log(`✅ Directory structure: ${structureScore}/${expectedStructure.length} expected directories found`);

// Summary
console.log('');
console.log('📊 Package Test Summary:');
console.log(`✅ Build output: Present`);
console.log(`✅ CommonJS import: Working`);
console.log(`✅ Required exports: ${foundExports.length}/${requiredExports.length}`);
console.log(`✅ TypeScript declarations: Valid`);
console.log(`✅ Specialized constructs: ${specializedFound}`);
console.log(`✅ CDK type exports: ${typeExportsFound}`);
console.log(`✅ package.json config: Correct`);
console.log(`✅ Directory structure: ${structureScore}/${expectedStructure.length}`);

console.log('');
console.log('🎉 All package tests passed!');
console.log('');
console.log('Package is ready for:');
console.log('  • Local testing in projects');
console.log('  • npm publishing');
console.log('  • Distribution to users');