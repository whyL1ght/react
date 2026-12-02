import { lazy } from "react";
import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import AuthLayout from "./components/AuthLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import NotFound from "./pages/NotFound";

const About = lazy(() => import("./pages/About"));
const Planets = lazy(() => import("./pages/Planets"));
const PlanetDetails = lazy(() => import("./pages/PlanetDetails"));
const Compare = lazy(() => import("./pages/Compare"));
const StarMap = lazy(() => import("./pages/StarMap"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Expeditions = lazy(() => import("./pages/Expeditions"));
const Ships = lazy(() => import("./pages/Ships"));
const Profile = lazy(() => import("./pages/Profile"));

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="planets" element={<Planets />} />
        <Route path="planets/:id" element={<PlanetDetails />} />
        <Route path="compare" element={<Compare />} />
        <Route path="map" element={<StarMap />} />

        <Route element={<ProtectedRoute />}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="expeditions" element={<Expeditions />} />
          <Route path="ships" element={<Ships />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        <Route element={<AuthLayout />}>
          <Route path="login" element={<Login />} />
          <Route path="signup" element={<Signup />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
