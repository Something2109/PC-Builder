/** The address of the MongoDB database, from the settings of the environment. */
export function mongoUri(get: (key: string) => string | undefined): string {
  const username = get("DATABASE_USERNAME");
  const password = get("DATABASE_PASSWORD");
  const auth =
    username && password ? `${encodeURIComponent(username)}:${encodeURIComponent(password)}@` : "";
  const host = get("MONGO_HOST") || "localhost:27017";
  return `mongodb://${auth}${host}/${get("DATABASE_NAME") || "PC_Builder"}`;
}
