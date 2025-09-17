import {
  Ticket,
  Coffee,
  ShoppingBag,
  List,
  MessageCircle,
  MapPin,
  CreditCard,
  FileText,
  Wrench,
  DollarSign,
  Users,
  ClipboardList,
  Home,
  Wallet,
  Bell,
} from "lucide-react";

export interface Link {
  name: string;
  path: string;
  icon: JSX.Element;
}

export const guestLinks: Link[] = [
  { name: "Home", path: "/", icon: <Home className="h-5 w-5 mr-2" /> },
  { name: "Rides", path: "/rides", icon: <Ticket className="h-5 w-5 mr-2" /> },
  {
    name: "Restaurants",
    path: "/restaurants",
    icon: <Coffee className="h-5 w-5 mr-2" />,
  },
  {
    name: "Stores",
    path: "/stores",
    icon: <ShoppingBag className="h-5 w-5 mr-2" />,
  },
];

export const customerLinks: Link[] = [
  // ...guestLinks,
  {
    name: "Top Up",
    path: "/topup",
    icon: <CreditCard className="h-5 w-5 mr-2" />,
  },
  {
    name: "Lost & Found",
    path: "/lostandfound",
    icon: <MapPin className="h-5 w-5 mr-2" />,
  },
  {
    name: "Notification",
    path: "/notification",
    icon: <Bell className="h-5 w-5 mr-2" />,
  },
];

const staffBaseLinks: Link[] = [
  { name: "Home", path: "/", icon: <Home className="h-5 w-5 mr-2" /> },
  {
    name: "Notification",
    path: "/notification",
    icon: <Bell className="h-5 w-5 mr-2" />,
  },
  {
    name: "Chat Public",
    path: "/chat/CH007",
    icon: <MessageCircle className="h-5 w-5 mr-2" />,
  },
];

export const staffRoles: Record<string, Link[]> = {
  "Customer Service Manager": [
    {
      name: "Broadcast",
      path: "/broadcast",
      icon: <FileText className="h-5 w-5 mr-2" />,
    },
  ],
  "Customer Service": [
    {
      name: "Rides",
      path: "/rides",
      icon: <Ticket className="h-5 w-5 mr-2" />,
    },
    {
      name: "Restaurants",
      path: "/restaurants",
      icon: <Coffee className="h-5 w-5 mr-2" />,
    },
    {
      name: "Chat Customer Service",
      path: "/chat-official",
      icon: <MessageCircle className="h-5 w-5 mr-2" />,
    },
    {
      name: "Create Customer",
      path: "/create-customer",
      icon: <Users className="h-5 w-5 mr-2" />,
    },
  ],
  "Lost and Found Staff": [
    {
      name: "Chat Lost & Found Staff",
      path: "/chat/CH011",
      icon: <MessageCircle className="h-5 w-5 mr-2" />,
    },
    {
      name: "Lost & Found Item",
      path: "/lostandfound",
      icon: <MapPin className="h-5 w-5 mr-2" />,
    },
  ],
  "Ride Manager": [
    {
      name: "Rides",
      path: "/rides",
      icon: <Ticket className="h-5 w-5 mr-2" />,
    },
    {
      name: "Proposal",
      path: "/proposal",
      icon: <FileText className="h-5 w-5 mr-2" />,
    },
    {
      name: "Maintenance",
      path: "/maintenances",
      icon: <Wrench className="h-5 w-5 mr-2" />,
    },
    {
      name: "View Income",
      path: "/transaction",
      icon: <Wallet className="h-5 w-5 mr-2" />,
    },
  ],
  "Ride Staff": [
    {
      name: "Rides",
      path: "/rides",
      icon: <Ticket className="h-5 w-5 mr-2" />,
    },
    {
      name: "View Income",
      path: "/transaction",
      icon: <Wallet className="h-5 w-5 mr-2" />,
    },
  ],
  "F&B Supervisor": [
    {
      name: "Restaurants",
      path: "/restaurants",
      icon: <Coffee className="h-5 w-5 mr-2" />,
    },
    {
      name: "Proposals",
      path: "/proposal",
      icon: <FileText className="h-5 w-5 mr-2" />,
    },
    {
      name: "View Income",
      path: "/transaction",
      icon: <Wallet className="h-5 w-5 mr-2" />,
    },
  ],
  Chef: [
    {
      name: "Order Status",
      path: "/transaction",
      icon: <ClipboardList className="h-5 w-5 mr-2" />,
    },
  ],
  Waiter: [
    {
      name: "Order Status",
      path: "/transaction",
      icon: <ClipboardList className="h-5 w-5 mr-2" />,
    },
  ],
  "Retail Manager": [
    {
      name: "Stores",
      path: "/stores",
      icon: <ShoppingBag className="h-5 w-5 mr-2" />,
    },
    {
      name: "Proposals",
      path: "/proposal",
      icon: <FileText className="h-5 w-5 mr-2" />,
    },
    {
      name: "View Income",
      path: "/transaction",
      icon: <Wallet className="h-5 w-5 mr-2" />,
    },
  ],
  "Sales Associate": [
    {
      name: "View Income",
      path: "/transaction",
      icon: <Wallet className="h-5 w-5 mr-2" />,
    },
  ],
  "Maintenance Manager": [
    {
      name: "Maintenance",
      path: "/maintenances",
      icon: <Wrench className="h-5 w-5 mr-2" />,
    },
    {
      name: "Chat Maintenance Official",
      path: "/chat-official",
      icon: <MessageCircle className="h-5 w-5 mr-2" />,
    },
  ],
  CEO: [
    {
      name: "Rides",
      path: "/rides",
      icon: <Ticket className="h-5 w-5 mr-2" />,
    },
    {
      name: "Maintenance",
      path: "/maintenances",
      icon: <Wrench className="h-5 w-5 mr-2" />,
    },
    {
      name: "Stores",
      path: "/stores",
      icon: <ShoppingBag className="h-5 w-5 mr-2" />,
    },
    {
      name: "Proposal",
      path: "/proposal",
      icon: <FileText className="h-5 w-5 mr-2" />,
    },
  ],
  CFO: [
    {
      name: "View Revenue",
      path: "/transaction",
      icon: <DollarSign className="h-5 w-5 mr-2" />,
    },
    {
      name: "Proposal",
      path: "/proposal",
      icon: <FileText className="h-5 w-5 mr-2" />,
    },
  ],
  COO: [
    {
      name: "Rides",
      path: "/rides",
      icon: <Ticket className="h-5 w-5 mr-2" />,
    },
    {
      name: "Maintenance",
      path: "/maintenances",
      icon: <Wrench className="h-5 w-5 mr-2" />,
    },
    {
      name: "Proposal",
      path: "/proposal",
      icon: <FileText className="h-5 w-5 mr-2" />,
    },
    {
      name: "Create Staff",
      path: "/create-staff",
      icon: <Users className="h-5 w-5 mr-2" />,
    },
  ],
};

export const getCustomerLinks = (assignedId: string): Link[] => {
  let roleSpecificLinks: Link[] = [];
  if (assignedId) {
    roleSpecificLinks.push({
      name: "Customer Service",
      path: `/chat/${assignedId}`,
      icon: <MessageCircle className="h-5 w-5 mr-2" />,
    });
  }
  return [...customerLinks, ...roleSpecificLinks];
};

export const getStaffLinks = (role: string, assignedId: string): Link[] => {
  let roleSpecificLinks = [...(staffRoles[role] || [])];
  if (role === "Chef" && assignedId) {
    roleSpecificLinks.unshift({
      name: "Assigned Restaurant",
      path: `/restaurant/${assignedId}`,
      icon: <Coffee className="h-5 w-5 mr-2" />,
    });
  }

  if (role === "Waiter" && assignedId) {
    roleSpecificLinks.unshift({
      name: "Assigned Restaurant",
      path: `/restaurant/${assignedId}`,
      icon: <Coffee className="h-5 w-5 mr-2" />,
    });
  }

  if (role === "Sales Associate" && assignedId) {
    roleSpecificLinks.unshift({
      name: "Assigned Store",
      path: `/store/${assignedId}`,
      icon: <ShoppingBag className="h-5 w-5 mr-2" />,
    });
  }

  if (role === "Maintenance Staff" && assignedId) {
    roleSpecificLinks.unshift({
      name: "Assigned Maintenance",
      path: `/maintenance/${assignedId}`,
      icon: <Wrench className="h-5 w-5 mr-2" />,
    });
  }

  if (role === "Ride Staff" && assignedId) {
    roleSpecificLinks.unshift({
      name: "Assigned Ride",
      path: `/ride/${assignedId}`,
      icon: <ClipboardList className="h-5 w-5 mr-2" />,
    });
  }

  if (role === "CEO" || role === "CFO" || role === "COO") {
    roleSpecificLinks.unshift({
      name: "Chat Division",
      path: `/chat/CH001`,
      icon: <MessageCircle className="h-5 w-5 mr-2" />,
    });
  }

  if (role === "Ride Manager") {
    roleSpecificLinks.unshift({
      name: "Chat Maintenance Official",
      path: `/chat/${assignedId}`,
      icon: <MessageCircle className="h-5 w-5 mr-2" />,
    });
  }

  if (
    role === "Customer Service" ||
    role === "Customer Service Manager" ||
    role === "Lost and Found Staff"
  ) {
    roleSpecificLinks.unshift({
      name: "Chat Division",
      path: `/chat/CH002`,
      icon: <MessageCircle className="h-5 w-5 mr-2" />,
    });
  }

  if (role === "Ride Manager" || role === "Ride Staff") {
    roleSpecificLinks.unshift({
      name: "Chat Division",
      path: `/chat/CH003`,
      icon: <MessageCircle className="h-5 w-5 mr-2" />,
    });
  }

  if (role === "F&B Supervisor" || role === "Chef" || role === "Waiter") {
    roleSpecificLinks.unshift({
      name: "Chat Division",
      path: `/chat/CH004`,
      icon: <MessageCircle className="h-5 w-5 mr-2" />,
    });
  }

  if (role === "Maintenance Manager" || role === "Maintenance Staff") {
    roleSpecificLinks.unshift({
      name: "Chat Division",
      path: `/chat/CH005`,
      icon: <MessageCircle className="h-5 w-5 mr-2" />,
    });
  }

  if (role === "Retail Manager" || role === "Sales Associate") {
    roleSpecificLinks.unshift({
      name: "Chat Division",
      path: `/chat/CH006`,
      icon: <MessageCircle className="h-5 w-5 mr-2" />,
    });
  }

  return [...staffBaseLinks, ...roleSpecificLinks];
};
