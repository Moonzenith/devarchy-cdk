# Release Process Documentation

This document outlines the complete process for releasing new versions of DevArchy CDK to npm.

## Overview

DevArchy CDK follows [Semantic Versioning](https://semver.org/) and maintains a structured release process to ensure quality and consistency. All releases are published to the [npm registry](https://www.npmjs.com/package/devarchy-cdk).

## Release Types

### Patch Release (x.x.X)
- Bug fixes
- Documentation updates
- Minor improvements that don't change the API
- Security patches

### Minor Release (x.X.x)
- New features that are backward compatible
- New constructs or methods
- Deprecation warnings (but not removal)
- Performance improvements

### Major Release (X.x.x)
- Breaking changes to existing APIs
- Removal of deprecated features
- Major architectural changes
- Changes to peer dependency requirements

## Pre-Release Checklist

Before starting any release, ensure the following conditions are met:

### Code Quality
- [ ] All tests pass (`npm test`)
- [ ] Build completes without errors (`npm run build`)
- [ ] Linting passes (`npm run lint`)
- [ ] Code formatting is consistent (`npm run format`)
- [ ] No TypeScript compilation errors
- [ ] All examples in `/examples` directory work correctly

### Documentation
- [ ] README.md is up to date with new features
- [ ] API documentation reflects current functionality
- [ ] CHANGELOG.md has been updated with changes
- [ ] All code examples in documentation are tested and working
- [ ] Breaking changes are clearly documented

### Dependencies
- [ ] All dependencies are up to date and secure
- [ ] Peer dependencies are correctly specified
- [ ] No unused dependencies in package.json
- [ ] Security audit passes (`npm audit`)

### Package Validation
- [ ] Package validation passes (`node scripts/validate-package.js`)
- [ ] Package size is reasonable (< 1MB recommended)
- [ ] Only necessary files are included in the package
- [ ] TypeScript declarations are generated correctly

## Release Process

### Step 1: Prepare the Release

1. **Create a release branch**
   ```bash
   git checkout -b release/v0.x.x
   ```

2. **Update version and changelog**
   ```bash
   # Use the version script to update version and changelog
   npm run version:bump
   
   # Or manually update:
   # - Update version in package.json
   # - Update CHANGELOG.md with new version and changes
   # - Commit changes
   ```

3. **Run full validation**
   ```bash
   npm run build
   npm run test:build
   node scripts/validate-package.js
   ```

4. **Test package installation**
   ```bash
   # Test in a clean environment
   npm run test:installation
   ```

### Step 2: Create Release PR

1. **Push release branch**
   ```bash
   git push origin release/v0.x.x
   ```

2. **Create Pull Request**
   - Title: `Release v0.x.x`
   - Include changelog entries in PR description
   - Request review from maintainers
   - Ensure all CI checks pass

### Step 3: Publish Release

Once the release PR is approved and merged:

1. **Checkout main branch**
   ```bash
   git checkout main
   git pull origin main
   ```

2. **Create and push git tag**
   ```bash
   git tag v0.x.x
   git push origin v0.x.x
   ```

3. **Publish to npm**
   ```bash
   # Dry run first to validate
   npm run publish:dry-run
   
   # If dry run looks good, publish
   npm run publish:release
   ```

4. **Create GitHub Release**
   - Go to GitHub releases page
   - Create new release from the tag
   - Copy changelog entries as release notes
   - Mark as pre-release if applicable

### Step 4: Post-Release Tasks

1. **Verify publication**
   - Check package appears on npm: https://www.npmjs.com/package/devarchy-cdk
   - Test installation: `npm install devarchy-cdk@latest`
   - Verify version is correct

2. **Update documentation**
   - Update any version-specific documentation
   - Update examples if needed
   - Announce release in appropriate channels

3. **Monitor for issues**
   - Watch for bug reports or installation issues
   - Be prepared to publish patch release if critical issues are found

## Version Management

### Automated Version Bumping

Use the version script for consistent version management:

```bash
# Patch version (0.2.7 -> 0.2.8)
npm run version:bump patch

# Minor version (0.2.7 -> 0.3.0)
npm run version:bump minor

# Major version (0.2.7 -> 1.0.0)
npm run version:bump major

# Pre-release (0.2.7 -> 0.2.8-alpha.0)
npm run version:bump prerelease --preid=alpha
```

### Manual Version Management

If you need to manually manage versions:

1. **Update package.json version**
2. **Update CHANGELOG.md** with new version section
3. **Commit changes** with message: `chore: bump version to v0.x.x`
4. **Create git tag**: `git tag v0.x.x`

## Changelog Management

### Format

Follow [Keep a Changelog](https://keepachangelog.com/) format:

```markdown
## [0.x.x] - YYYY-MM-DD

### Added
- New features

### Changed
- Changes to existing functionality

### Deprecated
- Features that will be removed in future versions

### Removed
- Features removed in this version

### Fixed
- Bug fixes

### Security
- Security improvements
```

### Guidelines

- **Be specific**: Describe what changed, not just that something changed
- **Include breaking changes**: Clearly mark any breaking changes
- **Reference issues**: Link to GitHub issues when applicable
- **User-focused**: Write from the perspective of package users
- **Categorize properly**: Use the correct section for each type of change

## Emergency Releases

For critical security issues or major bugs:

1. **Create hotfix branch** from the affected version tag
2. **Apply minimal fix** - only address the critical issue
3. **Follow expedited process**:
   - Skip some non-critical validation steps
   - Get expedited review
   - Publish immediately after merge
4. **Communicate urgency** in release notes and announcements

## Rollback Process

If a release has critical issues:

1. **Assess impact**: Determine if rollback is necessary
2. **Deprecate problematic version**:
   ```bash
   npm deprecate devarchy-cdk@0.x.x "Critical issue - use 0.x.y instead"
   ```
3. **Publish fixed version** as soon as possible
4. **Communicate issue** to users via:
   - GitHub issue
   - Release notes
   - README update if necessary

## Release Automation

### GitHub Actions (Future)

The project is set up for future automation with GitHub Actions:

```yaml
# .github/workflows/release.yml
name: Release
on:
  push:
    tags: ['v*']
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
          registry-url: 'https://registry.npmjs.org'
      - run: npm ci
      - run: npm run build
      - run: npm run test:build
      - run: npm publish
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

### Manual Process (Current)

Currently, releases are published manually using the scripts in the `/scripts` directory:

- `scripts/version.js` - Version management
- `scripts/publish.js` - Publishing with validation
- `scripts/validate-package.js` - Package validation

## Troubleshooting

### Common Issues

**Build fails during release:**
- Check TypeScript compilation errors
- Ensure all dependencies are installed
- Verify tsconfig.json is correct

**npm publish fails:**
- Check npm authentication: `npm whoami`
- Verify package name is available
- Check for network issues

**Version conflicts:**
- Ensure version in package.json matches git tag
- Check if version already exists on npm
- Verify semantic versioning rules

**Package validation fails:**
- Run `node scripts/validate-package.js` for details
- Check that all required files exist
- Verify package.json metadata is complete

### Getting Help

If you encounter issues during the release process:

1. Check this documentation first
2. Review previous release PRs for examples
3. Check GitHub Actions logs (when available)
4. Contact maintainers for assistance

## Security Considerations

### npm Authentication
- Use npm tokens with appropriate permissions
- Store tokens securely (GitHub Secrets for automation)
- Rotate tokens regularly

### Package Security
- Run security audits before each release
- Keep dependencies up to date
- Monitor for security advisories

### Access Control
- Limit npm publish permissions to maintainers only
- Use 2FA for npm accounts
- Review all changes before publishing

## Metrics and Monitoring

### Release Metrics
- Track release frequency
- Monitor download statistics
- Measure time from development to release

### Quality Metrics
- Test coverage percentage
- Build success rate
- User-reported issues per release

### Performance Metrics
- Package size over time
- Build time trends
- Installation time

## Continuous Improvement

### Regular Reviews
- Monthly review of release process
- Quarterly review of automation opportunities
- Annual review of tooling and practices

### Feedback Collection
- Gather feedback from contributors
- Monitor user issues and requests
- Track pain points in the process

### Process Updates
- Update this documentation when process changes
- Version control all process changes
- Communicate changes to all contributors