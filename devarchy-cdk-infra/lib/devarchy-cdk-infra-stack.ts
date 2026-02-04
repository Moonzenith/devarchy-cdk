import * as cdk from 'aws-cdk-lib';
import { Repository } from 'aws-cdk-lib/aws-codecommit';
import { Construct } from 'constructs';
import { FunctionConstruct } from '../../lib/compute'
import { PipeConstruct } from '../../lib/pipeline'

import { buildDev, buildLibrary, buildStage, pushToProd, testLibrary } from './build-specs'
import { AccountPrincipal, Effect, FederatedPrincipal, PolicyStatement, Role } from 'aws-cdk-lib/aws-iam';
// import { Group } from 'aws-cdk-lib/aws-iam';


export class DevarchyCdkInfraStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);
    // const adminGroup = Group.fromGroupName(this, 'admins', 'admin')
    // const devsGroup = Group.fromGroupName(this, 'devs', 'dev')




    const onSuccess = new FunctionConstruct(this, 'onSuccess')
    onSuccess.code(
      // @ts-ignore
      (async function handler(event) {
        console.log(JSON.stringify(event, null, 2))
        return { success: true }
      }).toString()
    )

    console.log('=)')

    const onError = new FunctionConstruct(this, 'onError')
    onError.code(
      // @ts-ignore
      (async function handler(event) {
        console.log(JSON.stringify(event, null, 2))
        return { success: false }
      }).toString()
    )

    // @ts-ignore
    const devPipeline = new PipeConstruct(this, 'pipeline')


    const repo = Repository.fromRepositoryName(this, 'devarchy-cdk', 'devarchy-cdk')

    devPipeline.source(repo, 'dev')

    // pipeline
    //   .build('library', buildLibrary)
    //   .addAction('test', testLibrary)
    const codeBuildGitPushPolicy = new PolicyStatement({
      effect: Effect.ALLOW,
      actions: [
        'codecommit:GitPush',
        'codecommit:GitPull',
        'codecommit:CreatePullRequest',
      ],
      resources: [repo.repositoryArn]
    });
    devPipeline
      .build('prod', buildDev, { extraPolicy: codeBuildGitPushPolicy })
    devPipeline
    // .then(onSuccess)
    //   .catch(onError)

    const stagePipeline = new PipeConstruct(this, 'stagePipeline')

    const MAIN_ACCOUNT_ID = process.env.MAIN_ACCOUNT_ID || '000000000000' // Best practice to use env vars

    const approverRole = new Role(this, 'ApproverRole', {
      assumedBy: new AccountPrincipal(MAIN_ACCOUNT_ID) // Use AccountPrincipal instead of FederatedPrincipal
    });

    // Add necessary permissions for pipeline approval
    approverRole.addToPolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: [
        'codepipeline:PutApprovalResult',
        'codepipeline:GetPipelineState',
        'codepipeline:ListPipelineExecutions'
      ],
      resources: [stagePipeline.pipeline.pipelineArn]
    }));

    stagePipeline.source(repo, 'stage')
    stagePipeline.build('build-stage', buildStage)
    stagePipeline.approval('appprove-stage', 'https://example.invalid').add(approverRole, 'federated-from-root')
    stagePipeline.build('push-to-prod', pushToProd)
    // stagePipeline
    //   .then(onSuccess)


    const prodPipeline = new PipeConstruct(this, 'prodPipeline')
    prodPipeline.source(repo, 'prod')
    prodPipeline.build('build-prod', buildStage)



    // TODO: darle permiso al pipeline o al build step a hacer push a la rama stage

  }
}
