import React, { useState, useEffect, useMemo } from "react";
import { 
  Plus, 
  Download, 
  Trash2, 
  Edit2, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  LayoutDashboard, 
  ListTodo,
  ExternalLink,
  Search,
  Calendar as CalendarIcon,
  Filter
} from "lucide-react";
import { format, parseISO, startOfDay, endOfDay, isWithinInterval } from "date-fns";
import Papa from "papaparse";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

import { api } from "@/src/lib/api";
import { WorkEntry } from "@/src/types";
import { cn } from "@/lib/utils";

const COLORS = ["#10b981", "#f59e0b", "#ef4444"];

export default function App() {
  const [entries, setEntries] = useState<WorkEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<WorkEntry | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dateRange, setDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined,
  });

  // Form State
  const [formData, setFormData] = useState<Partial<WorkEntry>>({
    date: new Date().toISOString(),
    project: "",
    workToDo: "",
    givenTime: "",
    completeTime: "",
    incomplete: "",
    complete: "Not Complete",
    websiteLink: "",
  });

  useEffect(() => {
    fetchEntries();
  }, []);

  const fetchEntries = async () => {
    try {
      const data = await api.getWorkEntries();
      setEntries(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingEntry?._id) {
        await api.updateWorkEntry(editingEntry._id, formData);
      } else {
        await api.createWorkEntry(formData as Omit<WorkEntry, "_id">);
      }
      setIsDialogOpen(false);
      setEditingEntry(null);
      setFormData({
        date: new Date().toISOString(),
        project: "",
        workToDo: "",
        givenTime: "",
        completeTime: "",
        incomplete: "",
        complete: "Not Complete",
        websiteLink: "",
      });
      fetchEntries();
    } catch (error) {
      console.error(error);
    }
  };

  const handleEdit = (entry: WorkEntry) => {
    setEditingEntry(entry);
    setFormData(entry);
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this entry?")) return;
    try {
      await api.deleteWorkEntry(id);
      fetchEntries();
    } catch (error) {
      console.error(error);
    }
  };

  const exportToCSV = () => {
    const csvData = entries.map(entry => ({
      Date: format(parseISO(entry.date), "yyyy-MM-dd"),
      Project: entry.project,
      "Work to do": entry.workToDo,
      "Given Time": entry.givenTime,
      "Complete Time": entry.completeTime,
      Incomplete: entry.incomplete,
      Status: entry.complete,
      "Website Link": entry.websiteLink,
    }));
    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `work_track_${format(new Date(), "yyyy-MM-dd")}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredEntries = useMemo(() => {
    return entries.filter(entry => {
      const matchesSearch = 
        entry.project.toLowerCase().includes(searchTerm.toLowerCase()) ||
        entry.workToDo.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === "all" || entry.complete === statusFilter;
      
      const entryDate = parseISO(entry.date);
      const matchesDate = !dateRange.from || !dateRange.to || 
        isWithinInterval(entryDate, { 
          start: startOfDay(dateRange.from), 
          end: endOfDay(dateRange.to) 
        });

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [entries, searchTerm, statusFilter, dateRange]);

  const stats = useMemo(() => {
    const total = entries.length;
    const completed = entries.filter(e => e.complete === "Done").length;
    const inProgress = entries.filter(e => e.complete === "In Progress").length;
    const notComplete = entries.filter(e => e.complete === "Not Complete").length;
    
    const projectCounts: Record<string, number> = {};
    entries.forEach(e => {
      projectCounts[e.project] = (projectCounts[e.project] || 0) + 1;
    });

    const chartData = [
      { name: "Done", value: completed },
      { name: "In Progress", value: inProgress },
      { name: "Not Complete", value: notComplete },
    ];

    const barData = Object.entries(projectCounts).map(([name, count]) => ({ name, count }));

    return { total, completed, inProgress, notComplete, chartData, barData };
  }, [entries]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-neutral-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-neutral-900"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans selection:bg-neutral-900 selection:text-white">
      {/* Header */}
      <header className="border-b border-neutral-200 bg-white sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-neutral-900 text-white p-1.5 rounded-lg">
              <ListTodo className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">WorkTrack Pro</h1>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={exportToCSV} className="hidden sm:flex items-center gap-2">
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger render={
                <Button size="sm" onClick={() => { setEditingEntry(null); setFormData({ date: new Date().toISOString(), project: "", workToDo: "", givenTime: "", completeTime: "", incomplete: "", complete: "Not Complete", websiteLink: "" }); }} className="flex items-center gap-2 bg-neutral-900 hover:bg-neutral-800 text-white">
                  <Plus className="w-4 h-4" />
                  Add Entry
                </Button>
              } />
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>{editingEntry ? "Edit Entry" : "Add New Work Entry"}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Date</label>
                      <Input 
                        type="date" 
                        value={formData.date ? format(parseISO(formData.date), "yyyy-MM-dd") : ""} 
                        onChange={(e) => setFormData({ ...formData, date: new Date(e.target.value).toISOString() })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Project</label>
                      <Input 
                        placeholder="Project Name" 
                        value={formData.project} 
                        onChange={(e) => setFormData({ ...formData, project: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Work to do</label>
                    <Input 
                      placeholder="What needs to be done?" 
                      value={formData.workToDo} 
                      onChange={(e) => setFormData({ ...formData, workToDo: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Given Time</label>
                      <Input 
                        placeholder="e.g. 10:00 AM" 
                        value={formData.givenTime} 
                        onChange={(e) => setFormData({ ...formData, givenTime: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Complete Time</label>
                      <Input 
                        placeholder="e.g. 2:00 PM" 
                        value={formData.completeTime} 
                        onChange={(e) => setFormData({ ...formData, completeTime: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Incomplete Notes</label>
                    <Input 
                      placeholder="Any pending items?" 
                      value={formData.incomplete} 
                      onChange={(e) => setFormData({ ...formData, incomplete: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Status</label>
                      <Select 
                        value={formData.complete} 
                        onValueChange={(value: any) => setFormData({ ...formData, complete: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Not Complete">Not Complete</SelectItem>
                          <SelectItem value="In Progress">In Progress</SelectItem>
                          <SelectItem value="Done">Done</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Website Link</label>
                      <Input 
                        placeholder="https://..." 
                        value={formData.websiteLink} 
                        onChange={(e) => setFormData({ ...formData, websiteLink: e.target.value })}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" className="w-full bg-neutral-900 hover:bg-neutral-800 text-white">
                      {editingEntry ? "Update Entry" : "Save Entry"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs defaultValue="dashboard" className="space-y-8">
          <TabsList className="bg-neutral-200/50 p-1 rounded-xl">
            <TabsTrigger value="dashboard" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <LayoutDashboard className="w-4 h-4 mr-2" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="entries" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <ListTodo className="w-4 h-4 mr-2" />
              Entries
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-8 animate-in fade-in duration-500">
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="border-none shadow-sm bg-white">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs uppercase tracking-wider font-semibold">Total Entries</CardDescription>
                  <CardTitle className="text-3xl font-bold">{stats.total}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-xs text-neutral-500 flex items-center gap-1">
                    <ListTodo className="w-3 h-3" />
                    Tracked work items
                  </div>
                </CardContent>
              </Card>
              <Card className="border-none shadow-sm bg-white">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs uppercase tracking-wider font-semibold">Completed</CardDescription>
                  <CardTitle className="text-3xl font-bold text-emerald-600">{stats.completed}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-xs text-neutral-500 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    {((stats.completed / (stats.total || 1)) * 100).toFixed(0)}% completion rate
                  </div>
                </CardContent>
              </Card>
              <Card className="border-none shadow-sm bg-white">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs uppercase tracking-wider font-semibold">In Progress</CardDescription>
                  <CardTitle className="text-3xl font-bold text-amber-500">{stats.inProgress}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-xs text-neutral-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Active tasks
                  </div>
                </CardContent>
              </Card>
              <Card className="border-none shadow-sm bg-white">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs uppercase tracking-wider font-semibold">Pending</CardDescription>
                  <CardTitle className="text-3xl font-bold text-rose-500">{stats.notComplete}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-xs text-neutral-500 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    Needs attention
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card className="border-none shadow-sm bg-white">
                <CardHeader>
                  <CardTitle className="text-lg font-bold">Status Distribution</CardTitle>
                  <CardDescription>Breakdown of task completion status</CardDescription>
                </CardHeader>
                <CardContent className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats.chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {stats.chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border-none shadow-sm bg-white">
                <CardHeader>
                  <CardTitle className="text-lg font-bold">Project Activity</CardTitle>
                  <CardDescription>Number of entries per project</CardDescription>
                </CardHeader>
                <CardContent className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.barData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={12} />
                      <YAxis axisLine={false} tickLine={false} fontSize={12} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: "#fff", borderRadius: "8px", border: "none", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}
                        cursor={{ fill: "#f5f5f5" }}
                      />
                      <Bar dataKey="count" fill="#171717" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="entries" className="space-y-6 animate-in fade-in duration-500">
            {/* Filters */}
            <Card className="border-none shadow-sm bg-white">
              <CardContent className="p-4 flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                  <Input 
                    placeholder="Search projects or tasks..." 
                    className="pl-10 bg-neutral-50 border-neutral-200"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[160px] bg-neutral-50 border-neutral-200">
                      <Filter className="w-4 h-4 mr-2" />
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="Done">Done</SelectItem>
                      <SelectItem value="In Progress">In Progress</SelectItem>
                      <SelectItem value="Not Complete">Not Complete</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="bg-neutral-50 border-neutral-200">
                        <CalendarIcon className="w-4 h-4 mr-2" />
                        {dateRange.from ? (
                          dateRange.to ? (
                            <>
                              {format(dateRange.from, "LLL dd")} - {format(dateRange.to, "LLL dd")}
                            </>
                          ) : (
                            format(dateRange.from, "LLL dd")
                          )
                        ) : (
                          "Filter Date"
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="end">
                      <Calendar
                        initialFocus
                        mode="range"
                        defaultMonth={dateRange.from}
                        selected={{ from: dateRange.from, to: dateRange.to }}
                        onSelect={(range: any) => setDateRange({ from: range?.from, to: range?.to })}
                        numberOfMonths={2}
                      />
                      <div className="p-3 border-t border-neutral-100 flex justify-end">
                        <Button variant="ghost" size="sm" onClick={() => setDateRange({ from: undefined, to: undefined })}>
                          Reset
                        </Button>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
              </CardContent>
            </Card>

            {/* Table */}
            <Card className="border-none shadow-sm bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-neutral-50">
                    <TableRow>
                      <TableHead className="w-[120px] font-bold text-neutral-900 italic serif">Date</TableHead>
                      <TableHead className="font-bold text-neutral-900 italic serif">Project</TableHead>
                      <TableHead className="font-bold text-neutral-900 italic serif">Work to do</TableHead>
                      <TableHead className="w-[100px] font-bold text-neutral-900 italic serif">Time</TableHead>
                      <TableHead className="w-[120px] font-bold text-neutral-900 italic serif">Status</TableHead>
                      <TableHead className="w-[100px] text-right font-bold text-neutral-900 italic serif">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredEntries.length > 0 ? (
                      filteredEntries.map((entry) => (
                        <TableRow key={entry._id} className="hover:bg-neutral-50/50 transition-colors group">
                          <TableCell className="font-mono text-xs text-neutral-500">
                            {format(parseISO(entry.date), "dd/MM/yyyy")}
                          </TableCell>
                          <TableCell className="font-medium">{entry.project}</TableCell>
                          <TableCell>
                            <div className="max-w-[300px]">
                              <p className="text-sm line-clamp-2">{entry.workToDo}</p>
                              {entry.incomplete && (
                                <p className="text-[10px] text-rose-500 mt-1 flex items-center gap-1">
                                  <AlertCircle className="w-3 h-3" />
                                  {entry.incomplete}
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-[10px] text-neutral-500 space-y-0.5">
                              {entry.givenTime && <div className="flex items-center gap-1"><Clock className="w-3 h-3" /> {entry.givenTime}</div>}
                              {entry.completeTime && <div className="flex items-center gap-1 text-emerald-600"><CheckCircle2 className="w-3 h-3" /> {entry.completeTime}</div>}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant="outline" 
                              className={cn(
                                "text-[10px] font-bold uppercase tracking-wider",
                                entry.complete === "Done" && "bg-emerald-50 text-emerald-700 border-emerald-200",
                                entry.complete === "In Progress" && "bg-amber-50 text-amber-700 border-amber-200",
                                entry.complete === "Not Complete" && "bg-rose-50 text-rose-700 border-rose-200"
                              )}
                            >
                              {entry.complete}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              {entry.websiteLink && (
                                <Button variant="ghost" size="icon" className="h-8 w-8" render={
                                  <a href={entry.websiteLink} target="_blank" rel="noopener noreferrer">
                                    <ExternalLink className="w-4 h-4" />
                                  </a>
                                } />
                              )}
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(entry)}>
                                <Edit2 className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-rose-500 hover:text-rose-600 hover:bg-rose-50" onClick={() => handleDelete(entry._id!)}>
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="h-32 text-center text-neutral-500">
                          No entries found matching your filters.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-200 bg-white mt-auto py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-neutral-500 italic serif">
            &copy; {new Date().getFullYear()} WorkTrack Pro. Precision tracking for professional workflows.
          </p>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" className="text-xs text-neutral-500">Privacy Policy</Button>
            <Button variant="ghost" size="sm" className="text-xs text-neutral-500">Terms of Service</Button>
          </div>
        </div>
      </footer>
    </div>
  );
}
