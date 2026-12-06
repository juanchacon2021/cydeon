import { getDailySales, getInventory, getOrders } from "@/lib/orders";
import { getSubscribers } from "@/lib/subscribers";
import { getUsersWithStats } from "@/lib/users";
import { AdminDashboardView } from "./admin-dashboard-view";

export async function AdminDashboard() {
  const [inventory, orders, subscribers, users, sales] = await Promise.all([
    getInventory(),
    getOrders(),
    getSubscribers(),
    getUsersWithStats(),
    getDailySales(14),
  ]);

  return (
    <AdminDashboardView
      inventory={inventory}
      orders={orders.map((order) => ({
        ...order,
        createdAt: order.createdAt.toISOString(),
      }))}
      subscribers={subscribers.map((subscriber) => ({
        ...subscriber,
        createdAt: subscriber.createdAt.toISOString(),
      }))}
      users={users.map((user) => ({
        ...user,
        createdAt: user.createdAt.toISOString(),
      }))}
      sales={sales}
    />
  );
}
