import { connect } from "./client.js";
import { insertSampleData } from "./sample-data.js";

const { db, close } = connect();
const added = await insertSampleData(db);
await close();
console.log(added ? "Sample data added." : "Services already exist, nothing added.");
