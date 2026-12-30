export type EnvironmentValues = Record<string, string>;

export type EnvironmentRecord = {
  id: string;
  name: string;
  workspaceId: string;
  values: EnvironmentValues;
};

export type ActiveEnvironment = EnvironmentRecord;
