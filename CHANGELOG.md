# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Comprehensive documentation for open source release
- README with project overview and examples
- MIT License
- Contributing guidelines
- Code of conduct
- Issue and pull request templates

## [0.2.7] - 2024-12-09

### Added
- Initial open source preparation
- Core constructs: FunctionConstruct, DynamoConstruct, RestApiConstruct, WebAppConstruct, GraphQlApiConstruct, WebSocketApiConstruct
- Lambda function support with inline code, local files, and S3 sources
- DynamoDB table creation with stream support
- REST API creation with Lambda integration, CORS, and authorization
- Static website hosting with CloudFront and custom domains
- GraphQL API support via AppSync
- WebSocket API support
- Lambda layers support
- Event-driven architecture with Lambda destinations
- DynamoDB direct integration with API Gateway
- Lambda@Edge support for CloudFront

### Changed
- Enhanced package metadata for npm discoverability
- Updated license to MIT

## [0.2.6] - 2024-11-15

### Added
- TinyVector database implementation
- TinyGraph database implementation
- Pipeline constructs for CI/CD

### Fixed
- Various bug fixes and improvements

## [0.2.0] - 2024-10-01

### Added
- Initial release of core constructs
- Basic Lambda, DynamoDB, and API Gateway support
- CloudFront and S3 integration
- Cognito authentication support

[Unreleased]: https://github.com/diegotorres0303/devarchy-cdk/compare/v0.2.7...HEAD
[0.2.7]: https://github.com/diegotorres0303/devarchy-cdk/compare/v0.2.6...v0.2.7
[0.2.6]: https://github.com/diegotorres0303/devarchy-cdk/compare/v0.2.0...v0.2.6
[0.2.0]: https://github.com/diegotorres0303/devarchy-cdk/releases/tag/v0.2.0
