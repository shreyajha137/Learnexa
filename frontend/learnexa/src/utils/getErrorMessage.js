// Services throw the backend's JSON body ({ error } or { message });
// network failures have neither.
const getErrorMessage = (err, fallback = "Something went wrong") =>
  err?.error || err?.message || fallback;

export default getErrorMessage;
