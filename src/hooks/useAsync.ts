import { useCallback, useEffect, useRef, useState } from 'react'

export interface AsyncState<T> {
  data: T | undefined
  loading: boolean
  error: Error | undefined
  reload: () => void
  setData: (updater: (prev: T | undefined) => T | undefined) => void
}

/** Loads data from the service layer with loading, error and retry states. */
export function useAsync<T>(fn: () => Promise<T>): AsyncState<T> {
  const [data, setDataState] = useState<T | undefined>(undefined)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | undefined>(undefined)
  const [nonce, setNonce] = useState(0)
  const fnRef = useRef(fn)
  useEffect(() => {
    fnRef.current = fn
  })

  useEffect(() => {
    let alive = true
    fnRef
      .current()
      .then((v) => {
        if (!alive) return
        setDataState(v)
        setError(undefined)
      })
      .catch((e: unknown) => {
        if (alive) setError(e instanceof Error ? e : new Error(String(e)))
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [nonce])

  const reload = useCallback(() => {
    setLoading(true)
    setError(undefined)
    setNonce((n) => n + 1)
  }, [])
  const setData = useCallback((u: (prev: T | undefined) => T | undefined) => setDataState(u), [])
  return { data, loading, error, reload, setData }
}
