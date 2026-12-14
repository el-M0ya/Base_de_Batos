import type { AccountName, AccountNamesApi } from '../types/accountName';

/** Demo names for the trainer and reviewer ids used by the routine mocks. */
const DEMO_NAMES: ReadonlyMap<number, string> = new Map([
  [10, 'Laura Pérez'],
  [11, 'Carlos Gómez'],
  [12, 'Marta Díaz'],
  [20, 'Andrés Rivero'],
]);

/** In-memory account name lookup; unknown ids are left out, like the backend. */
export const accountNamesApiMock: AccountNamesApi = {
  /** Returns the demo names of the known ids. */
  listNames(ids: readonly number[]): Promise<AccountName[]> {
    return Promise.resolve(
      ids.flatMap((id) => {
        const name = DEMO_NAMES.get(id);
        return name === undefined ? [] : [{ id, name }];
      }),
    );
  },
};
