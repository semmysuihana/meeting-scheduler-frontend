/// <reference types="vite/client" />

import { useCallback, useState } from "react";
import axios, { AxiosError } from "axios";

const serverName = import.meta.env.VITE_SERVER_API;

interface ApiError {
  message?: string;
  error?: string;
}

interface ApiResponse {
  success?: string;
  error?: string;
}

function readError(error: unknown) {
  const err = error as AxiosError<ApiError>;
  return (
    err.response?.data?.message ||
    err.response?.data?.error ||
    err.message ||
    "Unknown error"
  );
}

function url(endpoint = "") {
  if (!serverName) return "";
  return endpoint ? `${serverName}/${endpoint}` : serverName;
}

export default function ApiClient() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState("");

  const fetchData = useCallback(async <T,>(endpoint = ""): Promise<T[] | null> => {
    if (!serverName) {
      setAlert("API address is not configured");
      return null;
    }

    setLoading(true);
    try {
      const response = await axios.get(url(endpoint));
      if (!Array.isArray(response.data)) {
        setData([]);
        setAlert("Data not found");
        return null;
      }
      setData(response.data);
      return response.data as T[];
    } catch (error) {
      console.error("API Error:", readError(error));
      setAlert(readError(error));
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const postData = useCallback(async (endpoint?: string, body: object = {}) => {
    if (!serverName) {
      setAlert("API address is not configured");
      return;
    }
    setLoading(true);
    try {
      const response = await axios.post(url(endpoint), body);
      const res = response.data as ApiResponse;
      if (res?.success) setAlert(res.success);
      if (res?.error) setAlert(res.error);
    } catch (error) {
      setAlert(readError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  const putData = useCallback(async (endpoint?: string, body: object = {}) => {
    if (!serverName) {
      setAlert("API address is not configured");
      return;
    }
    setLoading(true);
    try {
      const response = await axios.put(url(endpoint), body);
      const res = response.data as ApiResponse;
      if (res?.success) setAlert(res.success);
      if (res?.error) setAlert(res.error);
    } catch (error) {
      setAlert(readError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  return { data, loading, alert, setAlert, fetchData, postData, putData };
}
