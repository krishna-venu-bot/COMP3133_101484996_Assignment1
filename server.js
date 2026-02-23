require("dotenv").config();
const express = require("express");
const { ApolloServer, gql } = require("apollo-server-express");
const connectDB = require("./config/db");
const typeDefs = require("./schema/typeDefs");
const resolvers = require("./resolvers");

async function startServer() {

  const app = express();

  connectDB();

  const server = new ApolloServer({
    typeDefs,
    resolvers,   
  });

  await server.start();

  server.applyMiddleware({ app });

  app.listen(4000, () => {
    console.log(`Server ready at http://localhost:4000${server.graphqlPath}`);
  });
}

startServer();