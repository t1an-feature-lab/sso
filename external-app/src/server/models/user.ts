import 'server-only'
import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes
} from 'sequelize'
import { providers, type Provider } from '@/common/provider'
import { db } from '../db'

export type GitHubTokens = {
  accessToken: string
  refreshToken: string
  accessTokenExpiresAt: number
  refreshTokenExpiresAt: number
}

export type GoogleTokens = {
  accessToken: string
  refreshToken: string | null
  accessTokenExpiresAt: number
}

export type AuthCenterTokens = {
  accessToken: string
  refreshToken: string | null
  accessTokenExpiresAt: number
}

class UserModel extends Model<
  InferAttributes<UserModel>,
  InferCreationAttributes<UserModel>
> {
  declare id: CreationOptional<string>
  declare provider: Provider
  declare providerUserId: string
  declare username: string
  declare avatarUrl: string | null
  declare githubTokens: GitHubTokens | null
  declare googleTokens: GoogleTokens | null
  declare authCenterOAuthTokens: AuthCenterTokens | null
  declare authCenterOIDCTokens: AuthCenterTokens | null
  declare createdAt: CreationOptional<Date>
}

export const User = UserModel.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    provider: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: { isIn: [[...providers]] }
    },
    providerUserId: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: { notEmpty: true }
    },
    username: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    avatarUrl: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    githubTokens: {
      type: DataTypes.JSONB,
      allowNull: true
    },
    googleTokens: {
      type: DataTypes.JSONB,
      allowNull: true
    },
    authCenterOAuthTokens: {
      type: DataTypes.JSONB,
      allowNull: true,
      field: 'auth_center_oauth_tokens'
    },
    authCenterOIDCTokens: {
      type: DataTypes.JSONB,
      allowNull: true,
      field: 'auth_center_oidc_tokens'
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  },
  {
    sequelize: db,
    modelName: 'User',
    tableName: 'external-app_users',
    underscored: true,
    updatedAt: false,
    indexes: [{ unique: true, fields: ['provider', 'provider_user_id'] }]
  }
)
