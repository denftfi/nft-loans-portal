import { ApolloClient, InMemoryCache, DocumentNode } from "@apollo/client/core";
import { COLLECTION_OFFER_GRAPH_URL } from "../constants";

export const client = new ApolloClient({
  uri: COLLECTION_OFFER_GRAPH_URL,
  cache: new InMemoryCache(),
});

export const apolloQuery = (uri: string, query: DocumentNode, variables?: object) =>
  new ApolloClient({ uri, cache: new InMemoryCache() })
    .query({ query, variables })
    .then((data) => data)
    .catch((err) => console.error("graph query error: ", err));
