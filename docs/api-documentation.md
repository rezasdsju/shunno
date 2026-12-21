# SHUNNO — API Documentation

**Status:** Only the root endpoint is implemented. Authentication, MongoDB, and other endpoints are not implemented.

## Base URL

Local development: `http://localhost:5000`

## Endpoints

### `GET /`

Returns the API status message. The endpoint requires no authentication and no request body, and can be opened directly in a browser.

**Response — `200 OK`**

```json
{
  "message": "SHUNNO API is running"
}
```
