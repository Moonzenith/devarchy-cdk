# Quick Release Guide

A condensed guide for experienced maintainers who need a quick reference for the release process.

## TL;DR Release Commands

```bash
# 1. Prepare release
git checkout -b release/v0.x.x
npm run version:bump [patch|minor|major]
npm run build && npm run test:build
npm run validate:package

# 2. Create PR and get approval
git push origin release/v0.x.x
# Create PR, get approval, merge

# 3. Publish
git checkout main && git pull
git tag v0.x.x && git push origin v0.x.x
npm run publish:dry-run
npm run publish:release

# 4. Create GitHub release
# Go to GitHub, create release from tag
```

## Pre-Flight Checklist (2 minutes)

- [ ] Tests pass: `npm test`
- [ ] Build works: `npm run build`
- [ ] Package validates: `npm run validate:package`
- [ ] Changelog updated
- [ ] Version bumped

## Release Types Quick Reference

| Type | Command | When to Use |
|------|---------|-------------|
| **Patch** | `npm run version:bump patch` | Bug fixes, docs, security patches |
| **Minor** | `npm run version:bump minor` | New features, backward compatible |
| **Major** | `npm run version:bump major` | Breaking changes, API changes |
| **Pre-release** | `npm run version:bump prerelease --preid=alpha` | Testing, beta features |

## Emergency Hotfix Process

```bash
# 1. Create hotfix from tag
git checkout -b hotfix/v0.x.y v0.x.x
# Apply minimal fix
git commit -m "fix: critical issue"

# 2. Version and publish immediately
npm run version:bump patch
npm run build && npm run test:build
git push origin hotfix/v0.x.y
# Get expedited review, merge

# 3. Publish immediately
git checkout main && git pull
git tag v0.x.y && git push origin v0.x.y
npm run publish:release
```

## Rollback Commands

```bash
# Deprecate problematic version
npm deprecate devarchy-cdk@0.x.x "Critical issue - use 0.x.y instead"

# Check current versions
npm info devarchy-cdk versions --json
```

## Validation Commands

```bash
# Full validation suite
npm run build
npm run test:build
npm run validate:package
npm run test:installation

# Quick checks
npm test
npm run lint
npm audit
```

## Common Issues & Fixes

**Build fails:**
```bash
npm run clean && npm run build
```

**Version already exists:**
```bash
npm run version:bump patch  # Bump to next version
```

**Git tag exists:**
```bash
git tag -d v0.x.x  # Delete local tag
git tag v0.x.x     # Recreate
```

**npm auth issues:**
```bash
npm whoami         # Check authentication
npm login          # Re-authenticate if needed
```

## Post-Release Verification

```bash
# Check package on npm
npm info devarchy-cdk@0.x.x

# Test installation
npm install devarchy-cdk@0.x.x

# Verify in clean environment
npx create-react-app test-app
cd test-app
npm install devarchy-cdk@0.x.x aws-cdk-lib constructs
```

## Documentation Updates

After release, update:
- [ ] GitHub release notes (copy from changelog)
- [ ] README badges if needed
- [ ] Examples if API changed
- [ ] Migration guide for breaking changes

## Monitoring

Watch for 24-48 hours after release:
- npm download stats
- GitHub issues
- User feedback
- Installation problems

## Emergency Contacts

- **Primary Maintainer**: Diego Torres (@diegotorres0303)
- **Backup Maintainer**: [TBD]
- **npm Account**: devarchy-cdk organization

## Useful Links

- [npm Package](https://www.npmjs.com/package/devarchy-cdk)
- [GitHub Releases](https://github.com/diegotorres0303/devarchy-cdk/releases)
- [Full Release Process](./RELEASE_PROCESS.md)
- [Version Management](./VERSION_MANAGEMENT.md)

---

**Last Updated**: 2024-12-10  
**Version**: 1.0