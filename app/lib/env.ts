import  {createEnv} from "@t3-oss/env-nextjs";
import {z} from "zod";
// this provide type safty for your env variables and also provide intellisense for them in your code editor
export const env = createEnv({
    server: {
     GITHUB_CLIENT_ID: z.string().min(1),
     GITHUB_CLIENT_SECRET: z.string(),
     GOOGLE_CLIENT_ID: z.string(),
     GOOGLE_CLIENT_SECRET: z.string(),
    },
    experimental__runtimeEnv: process.env,
});