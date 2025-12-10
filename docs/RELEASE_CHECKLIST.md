# Release Checklist Template

Use this checklist for every release to ensure consistency and quality.

## Release Information

- **Version**: `v0.x.x`
- **Release Type**: [ ] Patch [ ] Minor [ ] Major [ ] Pre-release
- **Release Date**: `YYYY-MM-DD`
- **Release Manager**: `@username`

## Pre-Release Validation

### Code Quality
- [ ] All tests pass (`npm test`)
- [ ] Build completes without errors (`npm run build`)
- [ ] Linting passes (`npm run lint`)
- [ ] Code formatting is consistent (`npm run format`)
- [ ] TypeScript compilation succeeds with no errors
- [ ] All examples work correctly
- [ ] Security audit passes (`npm audit`)

### Documentation
- [ ] README.md updated with new features/changes
- [ ] API documentation reflects current functionality
- [ ] CHANGELOG.md updated with version and changes
- [ ] Breaking changes clearly documented
- [ ] Migration guide updated (if needed)
- [ ] All code examples tested and working

### Package Validation
- [ ] Package validation passes (`node scripts/validate-package.js`)
- [ ] Package size is reasonable (current: `___KB`)
- [ ] Only necessary files included in package
- [ ] TypeScript declarations generated correctly
- [ ] Entry points (main, types) are correct
- [ ] Peer dependencies properly specified

### Dependencies
- [ ] All dependencies up to date
- [ ] No unused dependencies
- [ ] Peer dependency versions tested
- [ ] No security vulnerabilities

## Release Process

### Preparation
- [ ] Create release branch: `release/v0.x.x`
- [ ] Update version in package.json
- [ ] Update CHANGELOG.md with new version
- [ ] Commit version changes
- [ ] Run full test suite
- [ ] Test package installation (`npm run test:installation`)

### Review Process
- [ ] Push release branch to GitHub
- [ ] Create Pull Request with changelog in description
- [ ] Request review from maintainers
- [ ] All CI checks pass
- [ ] PR approved by required reviewers

### Publication
- [ ] Merge release PR to main
- [ ] Checkout and pull latest main branch
- [ ] Create git tag: `git tag v0.x.x`
- [ ] Push tag: `git push origin v0.x.x`
- [ ] Run dry-run publish: `npm run publish:dry-run`
- [ ] Publish to npm: `npm run publish:release`
- [ ] Verify package appears on npm registry

### Post-Release
- [ ] Create GitHub Release from tag
- [ ] Copy changelog entries to release notes
- [ ] Test installation of published package
- [ ] Update any version-specific documentation
- [ ] Announce release (if applicable)
- [ ] Monitor for immediate issues

## Rollback Plan (if needed)

If critical issues are discovered after release:

- [ ] Assess severity and impact
- [ ] Deprecate problematic version: `npm deprecate devarchy-cdk@0.x.x "reason"`
- [ ] Prepare hotfix with minimal changes
- [ ] Follow expedited release process for fix
- [ ] Communicate issue to users

## Release Notes Template

```markdown
## [0.x.x] - YYYY-MM-DD

### Added
- 

### Changed
- 

### Fixed
- 

### Deprecated
- 

### Removed
- 

### Security
- 
```

## Verification Commands

Run these commands to verify the release:

```bash
# Build and test
npm run build
npm run test:build

# Validate package
node scripts/validate-package.js

# Test installation
npm run test:installation

# Dry run publish
npm run publish:dry-run

# Check package info
npm info devarchy-cdk@0.x.x
```

## Sign-off

- [ ] Release Manager: `@username` - Date: `YYYY-MM-DD`
- [ ] Technical Review: `@username` - Date: `YYYY-MM-DD`
- [ ] Final Approval: `@username` - Date: `YYYY-MM-DD`

## Notes

Add any additional notes, issues encountered, or lessons learned:

```
[Add notes here]
```

---

**Template Version**: 1.0  
**Last Updated**: 2024-12-10  
**Next Review**: 2025-03-10