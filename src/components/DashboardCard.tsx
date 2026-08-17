import React from "react";

type Props = {
  title: string;
  value: React.ReactNode;
  subtitle?: string;
};

export default function DashboardCard({ title, value, subtitle }: Props) {
  return (
    <div className="bg-white rounded-lg shadow p-4 flex-1 min-w-[12rem]">
      <div className="text-sm text-gray-500">{title}</div>
      <div className="mt-2 text-2xl font-semibold">{value}</div>
      {subtitle && <div className="mt-1 text-xs text-gray-400">{subtitle}</div>}
    </div>
  );
}
