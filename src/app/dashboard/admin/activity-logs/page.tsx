
"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { getActivityLogs, ActivityLog } from "@/services/activity-log-service";
import { formatDistanceToNow } from "date-fns";
import { Badge } from "@/components/ui/badge";

const formatAction = (action: string) => {
  return action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
};

const getActionVariant = (action: string): "default" | "secondary" | "destructive" => {
  if (action.includes('delete') || action.includes('disable')) {
    return "destructive";
  }
  if (action.includes('approve') || action.includes('active')) {
    return "default";
  }
  return "secondary";
};


export default function AdminActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      const allLogs = await getActivityLogs();
      setLogs(allLogs);
      setIsLoading(false);
    }
    fetchData();
  }, []);

  return (
      <main className="flex flex-1 flex-col gap-8 p-4 md:p-8">
        <header>
          <h1 className="text-3xl font-bold font-headline">Admin Activity Logs</h1>
          <p className="text-muted-foreground">An audit trail of all administrative actions.</p>
        </header>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Log History</CardTitle>
            <CardDescription>
                {isLoading ? "Loading logs..." : `Showing the latest ${logs.length} actions.`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Admin</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead className="text-right">Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 15 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-64" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-5 w-28 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : logs.length > 0 ? (
                  logs.map(log => (
                    <TableRow key={log.id}>
                      <TableCell className="font-medium">{log.adminName}</TableCell>
                      <TableCell>
                        <Badge variant={getActionVariant(log.action)}>
                          {formatAction(log.action)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <p className="truncate max-w-sm" title={log.targetDescription}>
                          {log.targetDescription}
                        </p>
                      </TableCell>
                      <TableCell className="text-right">
                        {formatDistanceToNow(log.createdAt, { addSuffix: true })}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                      No activity logs found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
  );
}
