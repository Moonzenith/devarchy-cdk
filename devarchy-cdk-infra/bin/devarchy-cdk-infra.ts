#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { DevarchyCdkInfraStack } from '../lib/devarchy-cdk-infra-stack';

const env = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: 'us-east-2',//process.env.CDK_DEFAULT_REGION,
}

const app = new cdk.App();
new DevarchyCdkInfraStack(app, 'DevarchyCdkInfraStack', { env });