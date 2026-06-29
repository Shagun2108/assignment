import { GraphqlConfigService } from '../../config/graphql-config.service';
import { UserRole } from '../../common/schemas';

export interface GqlContext {
  role: UserRole;
}

/**
 * GQLoom response plugin — strips restricted fields based on JWT role.
 * Applied after resolver execution, before response serialization.
 */
export function createFieldVisibilityPlugin(config: GraphqlConfigService) {
  return {
    name: 'fieldVisibility',
    onResolveDone({ result, info }: { result: unknown; info: { parentType: { name: string }; fieldName: string } }) {
      if (result === null || result === undefined || typeof result !== 'object') {
        return result;
      }

      const role = (info as unknown as { contextValue?: GqlContext }).contextValue?.role ?? 'viewer';
      const fieldPath = `${info.parentType.name}.${info.fieldName}`;

      if (!config.isFieldVisible(fieldPath, role)) {
        return null;
      }

      return result;
    },
  };
}

/**
 * Post-processes a resolved object tree, removing restricted fields.
 */
export function stripRestrictedFields(
  obj: Record<string, unknown>,
  parentType: string,
  role: UserRole,
  config: GraphqlConfigService,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(obj)) {
    const fieldPath = `${parentType}.${key}`;
    if (!config.isFieldVisible(fieldPath, role)) {
      continue;
    }

    if (value && typeof value === 'object' && !Array.isArray(value)) {
      result[key] = stripRestrictedFields(
        value as Record<string, unknown>,
        key.charAt(0).toUpperCase() + key.slice(1),
        role,
        config,
      );
    } else {
      result[key] = value;
    }
  }

  return result;
}
