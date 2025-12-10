# Version Management Guide

This guide explains how DevArchy CDK manages versions, follows semantic versioning, and maintains changelog consistency.

## Semantic Versioning

DevArchy CDK follows [Semantic Versioning 2.0.0](https://semver.org/) specification.

### Version Format: MAJOR.MINOR.PATCH

```
0.2.7
│ │ │
│ │ └─ PATCH: Bug fixes, documentation updates
│ └─── MINOR: New features, backward compatible
└───── MAJOR: Breaking changes, API changes
```

### Version Types

#### PATCH (0.2.7 → 0.2.8)
**When to use:**
- Bug fixes that don't change the API
- Documentation updates
- Internal refactoring
- Security patches
- Performance improvements (non-breaking)

**Examples:**
- Fix TypeScript compilation error
- Update README with corrected examples
- Fix broken links in documentation
- Patch security vulnerability

#### MINOR (0.2.7 → 0.3.0)
**When to use:**
- New features that are backward compatible
- New constructs or methods
- New optional parameters
- Deprecation warnings (not removal)
- New functionality that doesn't break existing code

**Examples:**
- Add new `WebSocketApiConstruct`
- Add optional parameter to existing method
- Add new utility functions
- Deprecate old method while keeping it functional

#### MAJOR (0.2.7 → 1.0.0)
**When to use:**
- Breaking changes to existing APIs
- Removal of deprecated features
- Changes to method signatures
- Changes to peer dependency requirements
- Architectural changes that affect usage

**Examples:**
- Remove deprecated methods
- Change required parameters in constructor
- Update minimum Node.js version requirement
- Change return type of existing methods

### Pre-release Versions

For testing and beta releases:

```
0.3.0-alpha.0    # Alpha release
0.3.0-beta.1     # Beta release  
0.3.0-rc.2       # Release candidate
```

## Version Management Tools

### Automated Version Bumping

Use the version script for consistent version management:

```bash
# Patch version
npm run version:bump patch

# Minor version  
npm run version:bump minor

# Major version
npm run version:bump major

# Pre-release
npm run version:bump prerelease --preid=alpha
```

### Manual Version Management

If manual control is needed:

```bash
# Update package.json version
npm version patch --no-git-tag-version

# Or edit package.json directly
# Then commit and tag manually
git add package.json
git commit -m "chore: bump version to v0.2.8"
git tag v0.2.8
```

## Changelog Management

### Format Standards

DevArchy CDK follows [Keep a Changelog](https://keepachangelog.com/) format:

```markdown
# Changelog

## [Unreleased]
### Added
- New features in development

## [0.2.8] - 2024-12-10
### Added
- New WebSocket API construct
- Support for Lambda layers

### Changed
- Improved error messages in DynamoDB construct

### Fixed
- Fixed TypeScript compilation issue with GraphQL construct

### Deprecated
- Old authentication method (use AuthConstruct instead)

## [0.2.7] - 2024-12-09
### Added
- Initial open source release
```

### Changelog Sections

#### Added
New features, constructs, or capabilities:
```markdown
### Added
- New `TinyVectorConstruct` for vector database operations
- Support for Lambda@Edge in WebApp construct
- TypeScript strict mode compatibility
```

#### Changed
Changes to existing functionality that remain backward compatible:
```markdown
### Changed
- Improved error messages for missing peer dependencies
- Enhanced DynamoDB construct with better defaults
- Updated documentation with more examples
```

#### Deprecated
Features marked for removal in future versions:
```markdown
### Deprecated
- `oldMethod()` in FunctionConstruct (use `newMethod()` instead)
- Legacy authentication patterns (migrate to AuthConstruct)
```

#### Removed
Features removed in this version (breaking changes):
```markdown
### Removed
- Support for Node.js 14 (minimum now Node.js 16)
- Deprecated `legacyApi()` method
- Old configuration format
```

#### Fixed
Bug fixes and corrections:
```markdown
### Fixed
- Fixed circular dependency in API constructs
- Resolved TypeScript compilation errors
- Fixed broken examples in documentation
```

#### Security
Security-related improvements:
```markdown
### Security
- Updated dependencies to address security vulnerabilities
- Improved input validation in Lambda constructs
- Enhanced IAM policy generation
```

### Writing Good Changelog Entries

#### Be Specific
```markdown
# Good
- Fixed TypeScript compilation error in GraphQL construct when using strict mode

# Bad  
- Fixed bugs
```

#### User-Focused
```markdown
# Good
- Added support for custom domain names in WebApp construct

# Bad
- Refactored internal CloudFront configuration
```

#### Include Migration Information
```markdown
# Good
- **BREAKING**: Removed `oldMethod()` from FunctionConstruct. Use `newMethod()` instead.
  Migration: Replace `fn.oldMethod()` with `fn.newMethod()`

# Bad
- Removed old method
```

## Version Strategy

### Current Phase: Pre-1.0 (0.x.x)

During the pre-1.0 phase:
- **Minor versions** may include breaking changes
- **Patch versions** are for bug fixes only
- API is considered unstable and may change
- Focus on gathering feedback and stabilizing APIs

### Post-1.0 Strategy

Once 1.0.0 is released:
- **Strict semantic versioning** adherence
- **Major versions** only for breaking changes
- **Long-term support** for major versions
- **Deprecation warnings** before removal

## Release Cadence

### Regular Releases
- **Patch releases**: As needed for bug fixes
- **Minor releases**: Monthly or bi-monthly
- **Major releases**: Quarterly or as needed

### Emergency Releases
- **Security patches**: Immediate
- **Critical bug fixes**: Within 24-48 hours
- **Hotfixes**: As needed

## Version Compatibility

### Peer Dependencies

DevArchy CDK maintains compatibility with:

```json
{
  "peerDependencies": {
    "aws-cdk-lib": "^2.0.0",
    "constructs": "^10.0.0"
  }
}
```

### Node.js Compatibility

Current support matrix:

| DevArchy CDK | Node.js | AWS CDK | Status |
|--------------|---------|---------|--------|
| 0.2.x        | >=16.0  | ^2.0.0  | Active |
| 0.3.x        | >=16.0  | ^2.0.0  | Planned |
| 1.0.x        | >=18.0  | ^2.0.0  | Future |

### Backward Compatibility

#### Within Major Versions
- **Patch versions**: Fully backward compatible
- **Minor versions**: Backward compatible (may add features)
- **Deprecations**: Warned but functional

#### Across Major Versions
- **Breaking changes**: Documented with migration guide
- **Removed features**: Listed in changelog
- **Migration tools**: Provided when possible

## Version Validation

### Automated Checks

The version script validates:
- Version format follows semantic versioning
- Version is higher than current version
- Changelog is updated with new version
- Git working directory is clean

### Manual Validation

Before releasing, verify:
- All tests pass with new version
- Documentation reflects version changes
- Examples work with new version
- Peer dependencies are compatible

## Troubleshooting

### Common Version Issues

**Version already exists on npm:**
```bash
npm ERR! 403 Forbidden - PUT https://registry.npmjs.org/devarchy-cdk - You cannot publish over the previously published versions
```
**Solution:** Bump to next version number

**Git tag conflicts:**
```bash
fatal: tag 'v0.2.8' already exists
```
**Solution:** Delete local tag and create new one
```bash
git tag -d v0.2.8
git tag v0.2.8
```

**Changelog format errors:**
- Ensure dates are in YYYY-MM-DD format
- Check that version links are correct
- Verify section headers match standard format

### Version Recovery

If a version needs to be unpublished (within 24 hours):
```bash
npm unpublish devarchy-cdk@0.2.8
```

For older versions, use deprecation:
```bash
npm deprecate devarchy-cdk@0.2.8 "Critical bug - use 0.2.9 instead"
```

## Best Practices

### Version Planning
1. **Plan breaking changes** for major releases
2. **Group related features** in minor releases
3. **Release patches quickly** for critical fixes
4. **Communicate changes** clearly in changelog

### Development Workflow
1. **Update changelog** as you develop
2. **Use conventional commits** for automatic changelog generation
3. **Test thoroughly** before version bumps
4. **Review changes** before publishing

### Communication
1. **Announce major releases** to users
2. **Provide migration guides** for breaking changes
3. **Document deprecations** with timelines
4. **Respond quickly** to version-related issues

## Future Improvements

### Planned Enhancements
- Automated changelog generation from commits
- Integration with GitHub releases
- Automated version bumping based on commit messages
- Better tooling for managing pre-releases

### Tooling Roadmap
- GitHub Actions for automated releases
- Semantic release integration
- Better version validation scripts
- Automated compatibility testing