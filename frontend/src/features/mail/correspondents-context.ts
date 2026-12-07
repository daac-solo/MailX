import { createContext, useContext } from 'react'

/** Lowercased addresses of everyone you have written to (see CorrespondentsProvider). */
export const CorrespondentsContext = createContext<ReadonlySet<string>>(new Set())

/** Whether you have ever written to `address`. False outside a provider. */
export function useIsCorrespondent(address: string): boolean {
  return useContext(CorrespondentsContext).has(address.trim().toLowerCase())
}
