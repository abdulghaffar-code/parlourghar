import { SetMetadata } from "@nestjs/common";

export const ROLES_KEY = "roles";
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

export const CurrentUser = () =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (target: any, key: string, index: number) => {
    Reflect.defineMetadata(`custom:param_${index}`, "user", target, key);
  };
