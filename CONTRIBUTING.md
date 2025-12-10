# Contributing to DevArchy CDK

Thank you for your interest in contributing to DevArchy CDK! We welcome contributions from the community and are grateful for your support.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Ways to Contribute](#ways-to-contribute)
- [Development Setup](#development-setup)
- [Coding Standards](#coding-standards)
- [Testing Requirements](#testing-requirements)
- [Pull Request Process](#pull-request-process)
- [Review Process](#review-process)

## Code of Conduct

This project adheres to a Code of Conduct that all contributors are expected to follow. Please read [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before contributing.

## Ways to Contribute

There are many ways to contribute to DevArchy CDK:

- **Report bugs**: Submit detailed bug reports through GitHub issues
- **Suggest features**: Propose new features or enhancements
- **Improve documentation**: Fix typos, clarify instructions, or add examples
- **Write code**: Fix bugs or implement new features
- **Review pull requests**: Help review and test contributions from others
- **Share examples**: Create and share example projects using DevArchy CDK

## Development Setup

### Prerequisites

- Node.js 18.x or later
- npm or yarn package manager
- AWS CDK CLI (`npm install -g aws-cdk`)
- An AWS account for testing deployments (optional but recommended)

### Setting Up Your Development Environment

1. **Fork the repository** on GitHub

2. **Clone your fork** locally:
   ```bash
   git clone https://github.com/YOUR_USERNAME/devarchy-cdk.git
   cd devarchy-cdk
   ```

3. **Add the upstream repository**:
   ```bash
   git remote add upstream https://github.com/diegotorres0303/devarchy-cdk.git
   ```

4. **Install dependencies**:
   ```bash
   npm install
   ```

5. **Build the project**:
   ```bash
   npm run build
   ```

6. **Create a branch** for your changes:
   ```bash
   git checkout -b feature/your-feature-name
   ```

## Coding Standards

### TypeScript Style Guide

- Use TypeScript and JavaScript for all code
- Follow the existing code style and patterns
- Use meaningful variable and function names
- Add JSDoc comments for public APIs
- Keep functions focused and concise

### File Organization

- Place construct classes in appropriate directories (`api/`, `compute/`, `database/`, etc.)
- Export public APIs through `index.ts` files
- Keep related functionality together

### Naming Conventions

- **Classes**: PascalCase (e.g., `FunctionConstruct`, `DynamoConstruct`)
- **Methods**: camelCase (e.g., `addRoute`, `createLayer`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `DEFAULT_TIMEOUT`)
- **Files**: kebab-case (e.g., `function-construct.ts`)

### Code Quality

- Ensure your code compiles without errors: `npm run build`
- Fix any TypeScript errors or warnings
- Remove unused imports and variables
- Avoid using `any` type when possible

## Testing Requirements

### Current Testing Approach

While we're building out our automated test suite, we currently rely on:

1. **Manual testing**: Test your changes by deploying to an AWS account
2. **Example validation**: Ensure existing examples still work with your changes
3. **Type checking**: Verify TypeScript compilation succeeds

### Future Testing

We're working on adding:
- Unit tests for construct methods
- Integration tests for construct interactions
- Automated example deployment tests

If you'd like to contribute to our testing infrastructure, please reach out!

## Pull Request Process

### Before Submitting

1. **Update your branch** with the latest upstream changes:
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

2. **Build the project** to ensure no compilation errors:
   ```bash
   npm run build
   ```

3. **Test your changes** manually if applicable

4. **Update documentation** if you've changed APIs or added features:
   - Update relevant API documentation in `docs/api/`
   - Update README.md if needed
   - Add examples demonstrating new features

5. **Update CHANGELOG.md** with your changes under the `[Unreleased]` section

### Submitting Your Pull Request

1. **Push your branch** to your fork:
   ```bash
   git push origin feature/your-feature-name
   ```

2. **Open a pull request** on GitHub from your fork to the main repository

3. **Fill out the pull request template** completely:
   - Provide a clear description of your changes
   - Reference any related issues
   - Describe how you tested your changes
   - Check all applicable items in the checklist

4. **Respond to feedback** from reviewers promptly

### Pull Request Guidelines

- Keep pull requests focused on a single feature or bug fix
- Write clear, descriptive commit messages
- Include examples or screenshots if applicable
- Be patient and respectful during the review process

## Review Process

### What to Expect

1. **Initial review**: A maintainer will review your PR within a few days
2. **Feedback**: You may receive requests for changes or clarifications
3. **Iteration**: Make requested changes and push updates to your branch
4. **Approval**: Once approved, a maintainer will merge your PR
5. **Release**: Your changes will be included in the next release

### Review Criteria

Reviewers will check for:

- **Functionality**: Does the code work as intended?
- **Code quality**: Is the code clean, readable, and maintainable?
- **Documentation**: Are changes properly documented?
- **Compatibility**: Does it maintain backward compatibility?
- **Style**: Does it follow project conventions?

## Getting Help

If you need help or have questions:

- **Open an issue**: For bugs or feature discussions
- **Check existing issues**: Your question might already be answered
- **Review documentation**: Check the docs/ directory
- **Contact maintainers**: Reach out to the project maintainers

## Recognition

All contributors will be recognized in our release notes and documentation. Thank you for helping make DevArchy CDK better!

## License

By contributing to DevArchy CDK, you agree that your contributions will be licensed under the MIT License.
