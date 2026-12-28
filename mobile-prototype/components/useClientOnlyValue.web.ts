// During static rendering, use the server value. In the browser, use the client value.
export function useClientOnlyValue<S, C>(server: S, client: C): S | C {
  return typeof window === 'undefined' ? server : client
}
