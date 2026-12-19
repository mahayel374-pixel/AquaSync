import IssueDashboard from "./components/IssueDashboard";

export default function App() {
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  };

  return <IssueDashboard onLogout={handleLogout} />;
}