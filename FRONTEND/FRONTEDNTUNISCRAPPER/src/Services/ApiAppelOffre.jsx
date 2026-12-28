import axios from "axios";

const apiUrl = "http://localhost:5000/appelsoffres";

export async function getAllOffres() {
  return await axios.get(apiUrl);
}
