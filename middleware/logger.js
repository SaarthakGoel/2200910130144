const LogServerUrl = "http://20.244.56.144/evaluation-service/logs";
const AuthUrl = "http://20.244.56.144/evaluation-service/auth";

let cachedToken = null;
let tokenExpiry = 0;

async function getAuthToken() {
  const now = Math.floor(Date.now() / 1000);

  if (cachedToken && now < tokenExpiry) {
    return cachedToken;
  }

  const body = {
    email: "saarthak145@gmail.com",
    name: "saarthak goel",
    rollNo: "2200910130144",
    accessCode: "NWktBu",
    clientID: "878271e1-a55f-4b51-b236-daa3433b65f4",
    clientSecret: "BFAKDEQDVJuKvpSn",
  };

  const res = await fetch(AuthUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  })

  if (!res.ok) throw new Error("Failed to fetch auth token");

  const data = await res.json();
  cachedToken = `${data.token_type} ${data.access_token}`;
  tokenExpiry = data.expires_in;
  return cachedToken;
}


export async function Log(stack, level, pkg, message) {
  try {

    const token = await getAuthToken();

    const logData = { stack, level, package: pkg, message, timestamp: new Date().toDateString() }

    const response = await fetch(LogServerUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": token
            },
      body: JSON.stringify(logData)
    })

    console.log("logger res " , response);
  } catch (error) {
      console.error("Logging failed:", error);
  }
}