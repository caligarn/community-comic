import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Loader2, Trash2, BookOpen, Image as ImageIcon } from "lucide-react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Admin() {
  const { user, isAuthenticated, loading } = useAuth();
  const [, setLocation] = useLocation();
  const [deleteStoryId, setDeleteStoryId] = useState<number | null>(null);
  const [deletePanelId, setDeletePanelId] = useState<number | null>(null);
  const [selectedStoryId, setSelectedStoryId] = useState<number | undefined>(undefined);

  const { data: stories, isLoading: storiesLoading, refetch: refetchStories } = trpc.admin.getAllStories.useQuery();
  const { data: panels, isLoading: panelsLoading, refetch: refetchPanels } = trpc.admin.getAllPanels.useQuery(
    { storyId: selectedStoryId },
    { enabled: !!selectedStoryId }
  );

  const deleteStoryMutation = trpc.stories.delete.useMutation({
    onSuccess: () => {
      toast.success("Story deleted successfully");
      setDeleteStoryId(null);
      refetchStories();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete story");
    },
  });

  const deletePanelMutation = trpc.panels.delete.useMutation({
    onSuccess: () => {
      toast.success("Panel deleted successfully");
      setDeletePanelId(null);
      refetchPanels();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete panel");
    },
  });

  const updateStoryMutation = trpc.stories.update.useMutation({
    onSuccess: () => {
      toast.success("Story status updated");
      refetchStories();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update story");
    },
  });

  // Check if user is admin
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== 'admin') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <h2 className="text-2xl font-bold mb-4 text-foreground">Access Denied</h2>
        <p className="text-muted-foreground mb-6">You need admin privileges to access this page.</p>
        <Button asChild>
          <Link href="/">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Home
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-card-foreground">Admin Panel</h1>
              <p className="text-sm text-muted-foreground mt-1">Manage stories and moderate content</p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Home
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="container py-8">
        <Tabs defaultValue="stories" className="space-y-6">
          <TabsList>
            <TabsTrigger value="stories">
              <BookOpen className="h-4 w-4 mr-2" />
              Stories
            </TabsTrigger>
            <TabsTrigger value="panels">
              <ImageIcon className="h-4 w-4 mr-2" />
              Panels
            </TabsTrigger>
          </TabsList>

          {/* Stories Tab */}
          <TabsContent value="stories" className="space-y-4">
            {storiesLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : stories && stories.length > 0 ? (
              <div className="grid gap-4">
                {stories.map((story) => (
                  <Card key={story.id}>
                    <CardHeader>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <CardTitle>{story.title}</CardTitle>
                            <Badge variant={story.status === 'active' ? 'default' : 'secondary'}>
                              {story.status}
                            </Badge>
                          </div>
                          <CardDescription>
                            {story.description || "No description"}
                          </CardDescription>
                          <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                            <span>Created by: {story.creatorName || "Unknown"}</span>
                            <span>•</span>
                            <span>{story.panelCount} panels</span>
                            <span>•</span>
                            <span>{new Date(story.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Select
                            value={story.status}
                            onValueChange={(value) => {
                              updateStoryMutation.mutate({
                                id: story.id,
                                status: value as 'active' | 'completed' | 'archived',
                              });
                            }}
                          >
                            <SelectTrigger className="w-32">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="active">Active</SelectItem>
                              <SelectItem value="completed">Completed</SelectItem>
                              <SelectItem value="archived">Archived</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button variant="outline" size="sm" asChild>
                            <Link href={`/story/${story.id}`}>View</Link>
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => setDeleteStoryId(story.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-20">
                <BookOpen className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h4 className="text-xl font-semibold mb-2 text-foreground">No stories yet</h4>
              </div>
            )}
          </TabsContent>

          {/* Panels Tab */}
          <TabsContent value="panels" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Filter by Story</CardTitle>
                <CardDescription>Select a story to view its panels</CardDescription>
              </CardHeader>
              <CardContent>
                <Select
                  value={selectedStoryId?.toString()}
                  onValueChange={(value) => setSelectedStoryId(parseInt(value, 10))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a story..." />
                  </SelectTrigger>
                  <SelectContent>
                    {stories?.map((story) => (
                      <SelectItem key={story.id} value={story.id.toString()}>
                        {story.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {selectedStoryId && (
              <>
                {panelsLoading ? (
                  <div className="flex items-center justify-center py-20">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : panels && panels.length > 0 ? (
                  <div className="grid gap-4">
                    {panels.map((panel) => (
                      <Card key={panel.id}>
                        <CardContent className="p-4">
                            <div className="flex gap-4">
                              <img
                                src={panel.imageUrl}
                                alt={`Panel ${panel.panelNumber}`}
                                className="w-32 h-32 object-cover rounded"
                              />
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <Badge variant="outline">Panel {panel.panelNumber}</Badge>
                                  <span className="text-sm text-muted-foreground">
                                    by {panel.contributorName || panel.userName || "Anonymous"}
                                  </span>
                                </div>
                              <p className="text-sm text-foreground line-clamp-3">{panel.textContent}</p>
                              <p className="text-xs text-muted-foreground mt-2">
                                {new Date(panel.createdAt).toLocaleString()}
                              </p>
                            </div>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => setDeletePanelId(panel.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20">
                    <ImageIcon className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                    <h4 className="text-xl font-semibold mb-2 text-foreground">No panels in this story</h4>
                  </div>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Delete Story Confirmation */}
      <AlertDialog open={deleteStoryId !== null} onOpenChange={() => setDeleteStoryId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Story</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this story? This will also delete all associated panels. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteStoryId && deleteStoryMutation.mutate({ id: deleteStoryId })}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Panel Confirmation */}
      <AlertDialog open={deletePanelId !== null} onOpenChange={() => setDeletePanelId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Panel</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this panel? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletePanelId && deletePanelMutation.mutate({ id: deletePanelId })}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
