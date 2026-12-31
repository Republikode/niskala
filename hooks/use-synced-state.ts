import { useState, type Dispatch, type SetStateAction } from 'react'

// Keeps local mutable state in step with server props: whenever the server
// sends a new value (router.refresh, filter change) the local copy is replaced.
export function useSyncedState<T>(source: T): [T, Dispatch<SetStateAction<T>>] {
  const [state, setState] = useState(source)
  const [previousSource, setPreviousSource] = useState(source)

  if (source !== previousSource) {
    setPreviousSource(source)
    setState(source)
  }

  return [state, setState]
}
