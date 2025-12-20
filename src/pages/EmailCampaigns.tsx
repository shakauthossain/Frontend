import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Search,
  Mail,
  Send,
  Inbox,
  CheckCheck,
  Clock,
  User,
  Building,
  ChevronRight,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { getLeads, Lead, getConversation, regenerateEmail, sendEmail } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { LoadingSpinner } from "@/components/LoadingComponents";

interface EmailMessage {
  id: string;
  type: string;
  direction: "inbound" | "outbound";
  body: string;
  date: string;
}

interface Conversation {
  id: string;
  lead: Lead;
  lastMessage: string;
  timestamp: string;
  unread: boolean;
  status: "sent" | "replied" | "pending";
  messages?: EmailMessage[];
}

export default function EmailCampaignsPage() {
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [replyText, setReplyText] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const { toast } = useToast();

  const { data: leadsData, isLoading } = useQuery({
    queryKey: ["leads"],
    queryFn: () => getLeads(0, 50),
  });

  const leads = leadsData?.leads || [];

  // Get conversations from leads with conversation_id
  const conversations: Conversation[] = (leads || [])
    .filter((lead) => lead.mail_sent && lead.conversation_id)
    .map((lead) => ({
      id: lead.conversation_id!,
      lead,
      lastMessage: lead.punchline1 || "Email sent",
      timestamp: lead.created_at ? new Date(lead.created_at).toLocaleDateString() : "Recently",
      unread: false,
      status: "sent" as const,
    }));

  const filteredConversations = conversations.filter((conv) => {
    const matchesSearch =
      conv.lead.first_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.lead.last_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.lead.company?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.lead.email?.toLowerCase().includes(searchQuery.toLowerCase());

    if (activeTab === "all") return matchesSearch;
    if (activeTab === "sent") return matchesSearch && conv.status === "sent";
    if (activeTab === "replied") return matchesSearch && conv.status === "replied";
    if (activeTab === "pending") return matchesSearch && conv.status === "pending";
    return matchesSearch;
  });

  const fetchConversationMessages = async (conversation: Conversation) => {
    if (conversation.messages) return; // Already loaded
    
    setIsLoadingMessages(true);
    try {
      const data = await getConversation(conversation.id);
      setSelectedConversation({
        ...conversation,
        messages: data.messages,
      });
    } catch (error) {
      toast({
        title: "Failed to Load Messages",
        description: error instanceof Error ? error.message : "Could not fetch conversation",
        variant: "destructive",
      });
    } finally {
      setIsLoadingMessages(false);
    }
  };

  const handleConversationSelect = (conversation: Conversation) => {
    setSelectedConversation(conversation);
    fetchConversationMessages(conversation);
    setReplyText("");
  };

  const handleRegenerateReply = async () => {
    if (!selectedConversation) return;
    
    setIsRegenerating(true);
    try {
      const previousMessages = (selectedConversation.messages || []).map(msg => ({
        sender: msg.direction === "outbound" ? "agent" : "user",
        content: msg.body,
      }));
      
      const result = await regenerateEmail({
        contact_id: selectedConversation.lead.id,
        conversation_id: selectedConversation.id,
        previous_messages: previousMessages,
      });
      
      setReplyText(result.regenerated_email);
      toast({
        title: "Reply Generated",
        description: "AI-generated reply is ready to send",
      });
    } catch (error) {
      toast({
        title: "Generation Failed",
        description: error instanceof Error ? error.message : "Could not generate reply",
        variant: "destructive",
      });
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleSendReply = async () => {
    if (!selectedConversation || !replyText.trim()) return;
    
    try {
      await sendEmail(selectedConversation.lead.id, replyText);
      toast({
        title: "Email Sent",
        description: "Your reply has been sent successfully",
      });
      setReplyText("");
      // Refresh conversation to show new message
      fetchConversationMessages(selectedConversation);
    } catch (error) {
      toast({
        title: "Send Failed",
        description: error instanceof Error ? error.message : "Could not send email",
        variant: "destructive",
      });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "sent":
        return <CheckCheck className="w-4 h-4 text-success" />;
      case "replied":
        return <Mail className="w-4 h-4 text-primary" />;
      case "pending":
        return <Clock className="w-4 h-4 text-warning" />;
      default:
        return null;
    }
  };

  return (
    <DashboardLayout title="Email Campaigns">
      <div className="h-[calc(100vh-8rem)] flex rounded-lg border overflow-hidden bg-card">
        {/* Left panel - Conversations list */}
        <div className="w-full md:w-96 border-r flex flex-col">
          {/* Tabs */}
          <div className="p-4 border-b">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="w-full">
                <TabsTrigger value="all" className="flex-1">
                  <Inbox className="w-4 h-4 mr-1" />
                  All
                </TabsTrigger>
                <TabsTrigger value="sent" className="flex-1">
                  <Send className="w-4 h-4 mr-1" />
                  Sent
                </TabsTrigger>
                <TabsTrigger value="replied" className="flex-1">
                  <Mail className="w-4 h-4 mr-1" />
                  Replied
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Search */}
          <div className="p-4 border-b">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          {/* Conversations list */}
          <ScrollArea className="flex-1">
            {isLoading ? (
              <div className="py-12">
                <LoadingSpinner size="md" text="Loading conversations..." />
              </div>
            ) : filteredConversations.length > 0 ? (
              <div className="divide-y">
                {filteredConversations.map((conv) => (
                  <button
                    key={conv.id}
                    onClick={() => handleConversationSelect(conv)}
                    className={cn(
                      "w-full p-4 text-left hover:bg-muted/50 transition-colors",
                      selectedConversation?.id === conv.id && "bg-muted",
                      conv.unread && "bg-primary/5"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-primary flex items-center justify-center flex-shrink-0">
                        <User className="w-5 h-5 text-primary-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p
                            className={cn(
                              "font-medium truncate",
                              conv.unread && "font-semibold"
                            )}
                          >
                            {conv.lead.first_name} {conv.lead.last_name}
                          </p>
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            {conv.timestamp}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground truncate">
                          {conv.lead.company}
                        </p>
                        <p className="text-sm text-muted-foreground truncate mt-1">
                          {conv.lastMessage}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          {getStatusIcon(conv.status)}
                          <Badge variant="secondary" className="text-xs">
                            {conv.status}
                          </Badge>
                          {conv.unread && (
                            <span className="w-2 h-2 rounded-full bg-primary" />
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Mail className="w-12 h-12 mb-3 opacity-50" />
                <p className="font-medium">No conversations found</p>
                <p className="text-sm">Send emails to start conversations</p>
              </div>
            )}
          </ScrollArea>
        </div>

        {/* Right panel - Conversation view */}
        <div className="hidden md:flex flex-1 flex-col">
          {selectedConversation ? (
            <>
              {/* Header */}
              <div className="p-4 border-b flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-primary flex items-center justify-center">
                    <User className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <div>
                    <p className="font-semibold">
                      {selectedConversation.lead.first_name}{" "}
                      {selectedConversation.lead.last_name}
                    </p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Building className="w-3 h-3" />
                      <span>{selectedConversation.lead.company}</span>
                      <span>•</span>
                      <span>{selectedConversation.lead.email}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon">
                    <RefreshCw className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Messages */}
              <ScrollArea className="flex-1 p-4">
                {isLoadingMessages ? (
                  <div className="flex items-center justify-center h-full">
                    <LoadingSpinner size="md" text="Loading messages..." />
                  </div>
                ) : selectedConversation.messages && selectedConversation.messages.length > 0 ? (
                  <div className="space-y-4 max-w-3xl mx-auto">
                    {selectedConversation.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={cn(
                          "flex",
                          msg.direction === "outbound" ? "justify-end" : "justify-start"
                        )}
                      >
                        <div
                          className={cn(
                            "max-w-[80%] p-4 rounded-2xl",
                            msg.direction === "outbound"
                              ? "rounded-br-md bg-primary text-primary-foreground"
                              : "rounded-bl-md bg-muted"
                          )}
                        >
                          <p className="text-sm whitespace-pre-wrap">{msg.body}</p>
                          <p
                            className={cn(
                              "text-xs mt-2",
                              msg.direction === "outbound"
                                ? "opacity-70"
                                : "text-muted-foreground"
                            )}
                          >
                            {new Date(msg.date).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    <p>No messages in this conversation</p>
                  </div>
                )}
              </ScrollArea>

              {/* Reply composer */}
              <div className="p-4 border-t">
                <div className="max-w-3xl mx-auto space-y-3">
                  <Textarea
                    placeholder="Type your reply..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="min-h-[100px] resize-none"
                  />
                  <div className="flex items-center justify-between">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={handleRegenerateReply}
                      disabled={isRegenerating}
                    >
                      {isRegenerating ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Sparkles className="w-4 h-4 mr-2" />
                      )}
                      Generate Reply
                    </Button>
                    <Button 
                      variant="gradient" 
                      disabled={!replyText.trim()}
                      onClick={handleSendReply}
                    >
                      <Send className="w-4 h-4 mr-2" />
                      Send Reply
                    </Button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
              <Mail className="w-16 h-16 mb-4 opacity-50" />
              <p className="text-lg font-medium">Select a conversation</p>
              <p className="text-sm">Choose a conversation from the list to view messages</p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
