import { merge } from 'webpack-merge';
import { DefinePlugin } from 'webpack';
import { ModuleFederationPlugin } from '@module-federation/enhanced'
const { sentryWebpackPlugin } = require('@sentry/webpack-plugin');
import commonConfig from './webpack.common';

interface ProdConfigProps {
  moduleFederation: InstanceType<typeof ModuleFederationPlugin>;
  name: string;
  publicPath: string;
  envs: Record<string, string>;
  alias?: Record<string, string>;
  sentryProject?: string;
}

const DEFAULT_SENTRY_PROJECT = 'mfe-core';
const SENTRY_AUTH_TOKEN_KEY = 'MFE_SENTRY_AUTH_TOKEN';

const prodConfig = ({
  moduleFederation,
  publicPath,
  envs,
  sentryProject = DEFAULT_SENTRY_PROJECT,
}: ProdConfigProps) => {
  const { [SENTRY_AUTH_TOKEN_KEY]: envrcAuthToken, ...publicEnvs } = envs;
  const isProductionBuild = process.env.ENVIRONMENT_NAME === 'production';
  const sentryAuthToken = isProductionBuild
    ? envrcAuthToken || process.env.SENTRY_AUTH_TOKEN
    : undefined;

  return {
    mode: 'production',
    devtool: sentryAuthToken ? 'hidden-source-map' : false,
    output: {
      filename: '[name].[contenthash].js',
      publicPath: publicPath,
    },
    plugins: [
      new DefinePlugin({
        'process.env': JSON.stringify(publicEnvs),
      }),
      moduleFederation,
      sentryWebpackPlugin({
        org: 'blu-ip-ltda',
        project: sentryProject,
        authToken: sentryAuthToken,
        disable: !isProductionBuild,
        release: {
          create: false,
          finalize: false,
          inject: false,
        },
        sourcemaps: {
          filesToDeleteAfterUpload: ['./dist/**/*.map'],
        },
        errorHandler: (error: Error) => {
          console.warn(
            `[sentry] upload de sourcemap falhou, o build segue sem ele: ${error.message}`
          );
        },
      }),
    ],
  };
};

export default ({ moduleFederation, name, alias, publicPath, envs, sentryProject }: ProdConfigProps) => 
  merge(
    commonConfig({ alias, name }) as any,
    prodConfig({ moduleFederation, name, publicPath, envs, sentryProject }) as any
  );
