import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

let supabaseClient: any;

if (
  !supabaseUrl || 
  !supabaseAnonKey || 
  supabaseUrl === "your-supabase-url" || 
  supabaseAnonKey === "your-supabase-anon-key" ||
  supabaseUrl === ""
) {
  const createMockProxy = (): any => {
    const handler = {
      get(target: any, prop: string): any {
        if (prop === "auth") {
          return {
            getUser: async () => ({ data: { user: null }, error: null }),
            getSession: async () => ({ data: { session: null }, error: null }),
            onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
            signOut: async () => ({ error: null }),
            signInWithPassword: async () => ({ data: { user: null, session: null }, error: null }),
            signUp: async () => ({ data: { user: null, session: null }, error: null }),
          };
        }
        
        const mockChain = (isSingle = false): any => new Proxy({}, {
          get(chainTarget, chainProp) {
            if (chainProp === "then") {
              return (onfulfilled: any) => Promise.resolve(onfulfilled({
                data: isSingle ? null : [],
                error: null,
                count: 0
              }));
            }
            if (chainProp === "single" || chainProp === "maybeSingle") {
              return () => mockChain(true);
            }
            return () => mockChain(isSingle);
          }
        });

        if (prop === "channel") {
          const channelObj = {
            on: () => channelObj,
            subscribe: () => channelObj,
            unsubscribe: () => Promise.resolve("ok"),
          };
          return () => channelObj;
        }
        if (prop === "removeChannel") {
          return () => Promise.resolve("ok");
        }

        if (["from", "select", "insert", "update", "delete", "upsert", "eq", "neq", "gt", "lt", "order", "limit", "range", "single", "maybeSingle"].includes(prop)) {
          return () => mockChain(prop === "single" || prop === "maybeSingle");
        }

        return createMockProxy();
      }
    };
    return new Proxy(() => {}, handler);
  };
  supabaseClient = createMockProxy();
} else {
  supabaseClient = createClient(supabaseUrl, supabaseAnonKey)
}

export const supabase = supabaseClient;

