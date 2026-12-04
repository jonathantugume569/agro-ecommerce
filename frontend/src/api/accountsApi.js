import axiosClient from "./axiosClient";
import { clean } from "../utils/formatters";

export async function register(payload) {
  const { data } = await axiosClient.post("/accounts/register/", payload);
  return data;
}

export async function login(credentials) {
  const { data } = await axiosClient.post("/accounts/login/", credentials);
  return data;
}

export async function refreshToken(refresh) {
  const { data } = await axiosClient.post("/accounts/token/refresh/", { refresh });
  return data;
}

export async function getMe() {
  const { data } = await axiosClient.get("/accounts/me/");
  return data;
}

export async function getDealers(params = {}) {
  const { data } = await axiosClient.get("/accounts/dealers/", { params: clean(params) });
  return data;
}

export async function getDealer(id) {
  const { data } = await axiosClient.get(`/accounts/dealers/${id}/`);
  return data;
}

export async function getProfile() {
  const { data } = await axiosClient.get("/accounts/profile/");
  return data;
}

export async function updateProfile(payload) {
  const { data } = await axiosClient.patch("/accounts/profile/", payload);
  return data;
}

export async function getMyVerifications(params = {}) {
  const { data } = await axiosClient.get("/accounts/verification/", { params: clean(params) });
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return data && typeof data === "object" && data.status ? [data] : [];
}

export async function submitVerification(formData) {
  const { data } = await axiosClient.post("/accounts/verification/", formData);
  return data;
}

export async function getAdminVerifications(params = {}) {
  const { data } = await axiosClient.get("/accounts/admin/verifications/", {
    params: clean(params),
  });
  return data;
}

export async function reviewVerification(id, { action, admin_notes = "" }) {
  const { data } = await axiosClient.post(`/accounts/admin/verifications/${id}/review/`, {
    action,
    admin_notes,
  });
  return data;
}

export async function getAdminUsers(params = {}) {
  const { data } = await axiosClient.get("/accounts/admin/users/", { params: clean(params) });
  return data;
}
