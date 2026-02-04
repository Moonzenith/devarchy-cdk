
// [ ] Diego: buildspec pa la libreria
export const buildLibrary = {
  version: '0.2',
  phases: {
    install: {
      'runtime-versions': {
        nodejs: "latest"
      },
    },
    pre_build: {
      commands: [
        'cd lib',
        // 'npm i',
      ]
    },
    build: {
      commands: [
        // 'npm run build',
        // 'cd dist',
        'echo "npm publish"',
      ]
    },
    post_build: {
      commands: [
        'echo "post build!!"',
      ]
    },
  }
}


// TODO: cambiar esto para q corra comandos de test
export const testLibrary = {
  version: '0.2',
  phases: {
    install: {
      'runtime-versions': {
        nodejs: "latest"
      },
    },
    pre_build: {
      commands: [
        // 'cd lib',
        // 'npm i',
        'echo "doing stuff"'
      ]
    },
    build: {
      commands: [
        // 'npm run build',
        // 'cd dist',
        'echo "npm publish"',
      ]
    },
    post_build: {
      commands: [
        'echo "post build!!"',
      ]
    },
  }
}




export const buildDev = {
  version: '0.2',
  phases: {
    install: {
      'runtime-versions': {
        nodejs: "latest"
      },
    },
    pre_build: {
      commands: [
        'ls',
        'cd lib',
        'npm i',
        'cd ..',
        'cd devarchy-cdk-infra',
        'pwd',
        // 'npm i -g aws-cdk',
        'npm i',
      ]
    },
    build: {
      commands: [
        'set -e',
        'npm run cdk deploy --all --require-approval=never',
      ]
    },
    post_build: {
      commands: [
        'echo "post build!!"',
        'echo "ESO CARAJO 17"',
        // 'git checkout stage',
        // 'git merge dev',
        // 'git push stage',
        'commit_message=$(git log -1 --pretty=%B)',
        `aws codecommit create-pull-request \
        --title "metiendoselo-a-stage" \
        --description "$commit_message" \
        --targets repositoryName=devarchy-cdk,sourceReference=dev,destinationReference=stage`
      ]
    },
  }


}



export const buildStage = {
  version: '0.2',
  phases: {
    install: {
      'runtime-versions': {
        nodejs: "latest"
      },
    },
    pre_build: {
      commands: [
        'ls -a',
        'tree -a',
        // 'cd lib',
        // 'npm i',
        // 'cd ..',
        // 'cd devarchy-cdk-infra',
        // 'npm i',
      ]
    },
    build: {
      commands: [
        // 'npm run cdk deploy --all --require-approval never',
      ]
    },
  }
}


export const pushToProd = {
  version: '0.2',
  phases: {
    install: {
      'runtime-versions': {
        nodejs: "latest"
      },
    },
    pre_build: {
      commands: [
      ]
    },
    build: {
    },
    post_build: {
      commands: [
        'git checkout origin prod',
        'git merge stage',
        'git push origin prod',
      ]
    },
  }
}
