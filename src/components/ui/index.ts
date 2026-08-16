/**
 * UI Component Registry
 *
 * Exports of the shadcn/ui components used by the app. Only the components
 * the project imports are kept here — the rest were removed to keep the
 * dependency tree small and installs fast.
 */

// Typography & Layout
export { Badge } from "./badge"; // ~2KB - Status badges
export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent, CardAction } from "./card"; // ~3KB - Content containers

// Form Inputs
export { Button, buttonVariants } from "./button"; // ~3KB - Primary button component
export { Input } from "./input"; // ~2KB - Text input
export { Textarea } from "./textarea"; // ~2KB - Multi-line text input
export { Label } from "./label"; // ~1KB - Form labels
export { Switch } from "./switch"; // ~3KB - Toggle switch
export { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from "./input-otp"; // ~5KB - One-time code entry

// Selection
export { Select, SelectGroup, SelectValue, SelectTrigger, SelectContent, SelectLabel, SelectItem, SelectSeparator, SelectScrollUpButton, SelectScrollDownButton } from "./select"; // ~10KB - Native-feel select

// Overlays
export { Dialog, DialogTrigger, DialogPortal, DialogClose, DialogOverlay, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription } from "./dialog"; // ~6KB - Modal dialogs
export { AlertDialog, AlertDialogPortal, AlertDialogOverlay, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogFooter, AlertDialogTitle, AlertDialogDescription, AlertDialogAction, AlertDialogCancel } from "./alert-dialog"; // ~6KB - Confirm dialogs
export { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuCheckboxItem, DropdownMenuRadioItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuGroup, DropdownMenuPortal, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuRadioGroup } from "./dropdown-menu"; // ~8KB - Context/action menus
export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetHeader, SheetFooter, SheetTitle, SheetDescription } from "./sheet"; // ~6KB - Slide-over panels

// Navigation & layout
export { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "./accordion"; // ~4KB - Expandable sections
export { Tabs, TabsList, TabsTrigger, TabsContent } from "./tabs"; // ~4KB - Tab panels
export { Collapsible, CollapsibleTrigger, CollapsibleContent } from "./collapsible"; // ~3KB - Collapsible content

// Feedback
export { Avatar, AvatarImage, AvatarFallback } from "./avatar"; // ~3KB - User avatars
export { Toaster } from "./sonner"; // ~6KB - Toast notifications
