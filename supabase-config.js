
import { createClient } from
"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

import { auth } from "./firebase-config.js";

// SUPABASE CONFIGURATION

const supabaseUrl =
    "https://uhyqklqgkheqnjwnmiam.supabase.co";

const supabaseKey =
    "sb_publishable_Tj_DXOynsC75HLHOtU93Sw_zTO0VfjP";

// CONNECT SUPABASE WITH FIREBASE AUTH

const supabase = createClient(
    supabaseUrl,
    supabaseKey,
    {
        accessToken: async () => {

            const user = auth.currentUser;

            if (!user) {
                return null;
            }

            return await user.getIdToken(false);

        }
    }
);

// LIBRARY STORAGE BUCKET

const libraryStorage =
    supabase.storage.from("library");

// EXPORT SERVICES

export {
    supabase,
    libraryStorage
};
