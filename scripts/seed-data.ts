/**
 * Sample catalogue for demonstration. Prices are indicative SBD amounts
 * (excluding GST) and should be replaced with the current Harvey Norman price
 * list via Administration → CSV import before go-live.
 */
export type SeedCategory = { slug: string; name: string; description: string; image: string; sortOrder: number };

export const SEED_CATEGORIES: SeedCategory[] = [
  { slug: "laptops", name: "Laptops", description: "Business and productivity notebooks for officers in the office and the field.", image: "laptop", sortOrder: 1 },
  { slug: "desktops", name: "Desktops & All-in-Ones", description: "Workstations, small-form-factor PCs and all-in-one computers.", image: "desktop", sortOrder: 2 },
  { slug: "monitors", name: "Monitors", description: "Office displays, docking monitors and large-format screens.", image: "monitor", sortOrder: 3 },
  { slug: "tablets", name: "Tablets", description: "Tablets for mobile data collection and presentations.", image: "tablet", sortOrder: 4 },
  { slug: "printers", name: "Printers & Scanners", description: "Laser printers, multifunction devices and document scanners.", image: "printer", sortOrder: 5 },
  { slug: "networking", name: "Networking", description: "Switches, Wi-Fi access points, routers and cabling.", image: "networking", sortOrder: 6 },
  { slug: "storage", name: "Storage & Backup", description: "External drives, NAS appliances and flash storage.", image: "storage", sortOrder: 7 },
  { slug: "accessories", name: "Accessories & Peripherals", description: "Keyboards, mice, headsets, webcams, docks and bags.", image: "accessories", sortOrder: 8 },
  { slug: "power", name: "Power & UPS", description: "Uninterruptible power supplies and surge protection.", image: "power", sortOrder: 9 },
  { slug: "software", name: "Software & Licences", description: "Productivity, security and operating system licences.", image: "software", sortOrder: 10 },
];

export type SeedProduct = {
  sku: string;
  category: string;
  brand: string;
  name: string;
  shortDescription: string;
  price: number; // SBD, excluding GST
  availability?: "IN_STOCK" | "LOW_STOCK" | "ON_ORDER" | "OUT_OF_STOCK";
  specs: Record<string, string>;
  /** Stock photo file in public/images/products/photos (without .webp); falls back to the category illustration. */
  photo?: string;
};

export const SEED_PRODUCTS: SeedProduct[] = [
  // Laptops
  { sku: "HN-LT-HP-440G10", category: "laptops", brand: "HP", name: "ProBook 440 G10 14\" Laptop", shortDescription: "Reliable 14-inch business laptop with Intel Core i5 and all-day battery.", price: 11999, specs: { Processor: "Intel Core i5-1335U", Memory: "16GB DDR4", Storage: "512GB NVMe SSD", Display: "14\" FHD IPS anti-glare", "Operating system": "Windows 11 Pro", Weight: "1.38 kg", Warranty: "3 years on-site" }, photo: "laptop-business" },
  { sku: "HN-LT-DELL-L5440", category: "laptops", brand: "Dell", name: "Latitude 5440 14\" Laptop", shortDescription: "Secure, manageable business notebook with vPro and fingerprint reader.", price: 13499, specs: { Processor: "Intel Core i7-1355U", Memory: "16GB DDR4", Storage: "512GB NVMe SSD", Display: "14\" FHD", Security: "TPM 2.0, fingerprint reader", "Operating system": "Windows 11 Pro", Warranty: "3 years ProSupport" }, photo: "laptop-dell" },
  { sku: "HN-LT-LEN-E14G5", category: "laptops", brand: "Lenovo", name: "ThinkPad E14 Gen 5 Laptop", shortDescription: "Durable ThinkPad with spill-resistant keyboard, ideal for general office use.", price: 10499, specs: { Processor: "AMD Ryzen 5 7530U", Memory: "16GB DDR4", Storage: "512GB SSD", Display: "14\" WUXGA IPS", "Operating system": "Windows 11 Pro", Warranty: "1 year depot" }, photo: "laptop-thinkpad" },
  { sku: "HN-LT-APL-MBA13M3", category: "laptops", brand: "Apple", name: "MacBook Air 13\" M3", shortDescription: "Lightweight, silent laptop with exceptional battery life.", price: 15999, availability: "LOW_STOCK", specs: { Processor: "Apple M3 8-core CPU", Memory: "16GB unified memory", Storage: "512GB SSD", Display: "13.6\" Liquid Retina", Battery: "Up to 18 hours", Warranty: "1 year" }, photo: "macbook-air" },
  { sku: "HN-LT-ASUS-B1502", category: "laptops", brand: "ASUS", name: "ExpertBook B1 15.6\" Laptop", shortDescription: "Value 15.6-inch laptop with numeric keypad for data-entry roles.", price: 7999, specs: { Processor: "Intel Core i5-1235U", Memory: "8GB DDR4", Storage: "256GB SSD", Display: "15.6\" FHD", "Operating system": "Windows 11 Pro", Warranty: "1 year" }, photo: "laptop-business" },

  // Desktops
  { sku: "HN-PC-HP-PRO400G9", category: "desktops", brand: "HP", name: "Pro Tower 400 G9 Desktop", shortDescription: "Expandable business tower for standard office workloads.", price: 8999, specs: { Processor: "Intel Core i5-13500", Memory: "16GB DDR4", Storage: "512GB SSD", Ports: "6x USB, HDMI, DisplayPort", "Operating system": "Windows 11 Pro", Warranty: "3 years" }, photo: "desktop-tower" },
  { sku: "HN-PC-DELL-OPT7010", category: "desktops", brand: "Dell", name: "OptiPlex 7010 Small Form Factor", shortDescription: "Compact, quiet desktop suited to front-desk and shared areas.", price: 9499, specs: { Processor: "Intel Core i5-13500", Memory: "16GB DDR4", Storage: "512GB SSD", "Form factor": "Small form factor", "Operating system": "Windows 11 Pro", Warranty: "3 years" }, photo: "desktop-sff" },
  { sku: "HN-PC-LEN-M70A", category: "desktops", brand: "Lenovo", name: "ThinkCentre M70a 24\" All-in-One", shortDescription: "Space-saving all-in-one with built-in webcam for video meetings.", price: 11499, specs: { Processor: "Intel Core i5-12500", Memory: "16GB", Storage: "512GB SSD", Display: "23.8\" FHD IPS", Camera: "1080p privacy-shutter webcam", Warranty: "3 years" }, photo: "all-in-one" },

  // Monitors
  { sku: "HN-MN-DELL-P2425H", category: "monitors", brand: "Dell", name: "P2425H 24\" Professional Monitor", shortDescription: "Height-adjustable 24-inch IPS monitor with USB-C.", price: 2899, specs: { Size: "23.8\"", Resolution: "1920 x 1080", Panel: "IPS, 100Hz", Inputs: "HDMI, DisplayPort, USB-C", Stand: "Height, tilt, swivel, pivot", Warranty: "3 years" }, photo: "monitor" },
  { sku: "HN-MN-HP-E27G5", category: "monitors", brand: "HP", name: "E27 G5 27\" FHD Monitor", shortDescription: "Ergonomic 27-inch business display with low blue light.", price: 3299, specs: { Size: "27\"", Resolution: "1920 x 1080", Panel: "IPS", Inputs: "HDMI, DisplayPort, VGA", Warranty: "3 years" }, photo: "monitor" },
  { sku: "HN-MN-SAM-S27C900", category: "monitors", brand: "Samsung", name: "ViewFinity S9 27\" 5K Monitor", shortDescription: "High-resolution display for design and media work.", price: 13999, availability: "ON_ORDER", specs: { Size: "27\"", Resolution: "5120 x 2880", Inputs: "Thunderbolt 4, Mini DP, USB-C", Camera: "4K detachable", Warranty: "3 years" }, photo: "monitor" },
  { sku: "HN-MN-LG-55UR", category: "monitors", brand: "LG", name: "55\" 4K UHD Commercial Display", shortDescription: "Large-format display for meeting rooms and briefings.", price: 9999, specs: { Size: "55\"", Resolution: "3840 x 2160", Operation: "16/7", Inputs: "3x HDMI, USB", Mounting: "VESA 300 x 300", Warranty: "2 years" }, photo: "display-meeting" },

  // Tablets
  { sku: "HN-TB-APL-IPAD10", category: "tablets", brand: "Apple", name: "iPad 10.9\" Wi-Fi + Cellular 64GB", shortDescription: "Versatile tablet with 4G for field data collection.", price: 6499, specs: { Display: "10.9\" Liquid Retina", Chip: "A14 Bionic", Storage: "64GB", Connectivity: "Wi-Fi 6, 4G/5G", Warranty: "1 year" }, photo: "ipad" },
  { sku: "HN-TB-SAM-TABS9FE", category: "tablets", brand: "Samsung", name: "Galaxy Tab S9 FE 5G", shortDescription: "Rugged IP68 Android tablet with S Pen included.", price: 5999, specs: { Display: "10.9\" TFT", Storage: "128GB + microSD", Connectivity: "Wi-Fi 6, 5G", Durability: "IP68", Accessories: "S Pen included", Warranty: "1 year" }, photo: "tablet-samsung" },

  // Printers
  { sku: "HN-PR-HP-M4103FDW", category: "printers", brand: "HP", name: "LaserJet Pro MFP 4103fdw", shortDescription: "Mono laser multifunction: print, copy, scan and fax.", price: 7499, specs: { Type: "Mono laser MFP", Speed: "40 ppm", Duplex: "Automatic", Connectivity: "Ethernet, Wi-Fi, USB", "Monthly duty": "80,000 pages", Warranty: "1 year" }, photo: "printer-mfp" },
  { sku: "HN-PR-BRO-L3770", category: "printers", brand: "Brother", name: "MFC-L3770CDW Colour Laser MFP", shortDescription: "Colour laser all-in-one for small offices.", price: 6299, specs: { Type: "Colour LED MFP", Speed: "24 ppm", Duplex: "Automatic", Connectivity: "Ethernet, Wi-Fi, NFC", Warranty: "3 years" }, photo: "printer-touch" },
  { sku: "HN-PR-EPS-ET5850", category: "printers", brand: "Epson", name: "EcoTank ET-5850 Ink Tank MFP", shortDescription: "Very low cost-per-page colour printing with refillable tanks.", price: 8999, availability: "LOW_STOCK", specs: { Type: "Ink tank MFP", Speed: "25 ppm", Duplex: "Automatic", Connectivity: "Ethernet, Wi-Fi", Yield: "Up to 7,500 pages black", Warranty: "2 years" }, photo: "printer-inkjet" },
  { sku: "HN-SC-FUJ-IX1600", category: "printers", brand: "Fujitsu", name: "ScanSnap iX1600 Document Scanner", shortDescription: "Fast duplex document scanner for records digitisation.", price: 5499, specs: { Speed: "40 ppm duplex", Feeder: "50 sheets", Connectivity: "Wi-Fi, USB", Software: "ScanSnap Home, OCR", Warranty: "1 year" } },

  // Networking
  { sku: "HN-NW-UBQ-U6PRO", category: "networking", brand: "Ubiquiti", name: "UniFi U6 Pro Wi-Fi 6 Access Point", shortDescription: "Ceiling-mount Wi-Fi 6 access point for 300+ clients.", price: 2199, specs: { Standard: "Wi-Fi 6 (802.11ax)", Throughput: "5.3 Gbps aggregate", Power: "PoE+", Management: "UniFi Network", Warranty: "1 year" }, photo: "wireless-ap" },
  { sku: "HN-NW-TPL-SG3428", category: "networking", brand: "TP-Link", name: "Omada SG3428 24-Port Managed Switch", shortDescription: "24-port gigabit L2+ managed switch with 4 SFP uplinks.", price: 3499, specs: { Ports: "24x Gigabit RJ45, 4x SFP", Layer: "L2+ managed", Management: "Omada SDN, web, CLI", "Rack mount": "1U", Warranty: "Limited lifetime" }, photo: "switch-tplink" },
  { sku: "HN-NW-CIS-CBS350", category: "networking", brand: "Cisco", name: "CBS350-24P 24-Port PoE+ Switch", shortDescription: "Business managed switch with 195W PoE budget.", price: 8499, availability: "ON_ORDER", specs: { Ports: "24x Gigabit PoE+, 4x SFP", "PoE budget": "195W", Layer: "L3 lite", Warranty: "Limited lifetime" }, photo: "switch-poe" },
  { sku: "HN-NW-UBQ-UDMPRO", category: "networking", brand: "Ubiquiti", name: "UniFi Dream Machine Pro", shortDescription: "All-in-one security gateway and network controller.", price: 5999, specs: { WAN: "1x 10G SFP+, 1x Gigabit", LAN: "8-port Gigabit switch", Features: "IDS/IPS, VPN, NVR", "Rack mount": "1U", Warranty: "1 year" }, photo: "network-gateway" },
  { sku: "HN-NW-CAT6-305", category: "networking", brand: "Generic", name: "Cat6 UTP Cable Box 305m", shortDescription: "Solid-core Cat6 cable for structured cabling installs.", price: 1499, specs: { Category: "Cat6 UTP", Length: "305 m", Conductor: "23 AWG solid copper", Jacket: "PVC, blue" }, photo: "network-cable" },

  // Storage
  { sku: "HN-ST-SYN-DS923", category: "storage", brand: "Synology", name: "DiskStation DS923+ 4-Bay NAS", shortDescription: "Centralised file storage and backup for departments.", price: 7999, specs: { Bays: "4 (expandable to 9)", CPU: "AMD Ryzen R1600", Memory: "4GB ECC", Network: "2x Gigabit, optional 10GbE", Drives: "Not included", Warranty: "3 years" }, photo: "nas" },
  { sku: "HN-ST-WD-RED8TB", category: "storage", brand: "WD", name: "Red Plus 8TB NAS Hard Drive", shortDescription: "NAS-optimised 3.5\" drive for 24/7 operation.", price: 3299, specs: { Capacity: "8TB", Interface: "SATA 6Gb/s", Speed: "5640 RPM class", Workload: "180 TB/yr", Warranty: "3 years" }, photo: "hdd" },
  { sku: "HN-ST-SAM-T7-2TB", category: "storage", brand: "Samsung", name: "T7 Portable SSD 2TB", shortDescription: "Rugged, pocket-sized USB-C SSD for backups and transfers.", price: 2499, specs: { Capacity: "2TB", Interface: "USB 3.2 Gen 2 (USB-C)", Speed: "Up to 1,050 MB/s", Encryption: "AES 256-bit", Warranty: "3 years" }, photo: "ssd-portable" },

  // Accessories
  { sku: "HN-AC-LOG-MK295", category: "accessories", brand: "Logitech", name: "MK295 Silent Wireless Keyboard & Mouse", shortDescription: "Quiet wireless desktop set for open-plan offices.", price: 499, specs: { Connection: "USB receiver, 2.4 GHz", Battery: "Up to 36 months (keyboard)", Layout: "Full size with numpad", Warranty: "1 year" }, photo: "keyboard-mouse" },
  { sku: "HN-AC-LOG-C920S", category: "accessories", brand: "Logitech", name: "C920s Pro HD Webcam", shortDescription: "1080p webcam with privacy shutter for video conferencing.", price: 899, specs: { Resolution: "1080p / 30fps", Microphones: "Dual stereo", Privacy: "Lens shutter", Connection: "USB-A" }, photo: "webcam" },
  { sku: "HN-AC-JBR-EV2-65", category: "accessories", brand: "Jabra", name: "Evolve2 65 Wireless Headset", shortDescription: "Certified Teams headset with noise-cancelling microphone.", price: 2799, specs: { Type: "Stereo, on-ear", Connection: "Bluetooth + USB-A dongle", Battery: "Up to 37 hours", Certification: "Microsoft Teams", Warranty: "2 years" }, photo: "headset" },
  { sku: "HN-AC-DELL-WD19S", category: "accessories", brand: "Dell", name: "WD19S USB-C Docking Station", shortDescription: "Single-cable dock for laptops: displays, network and charging.", price: 2299, specs: { Connection: "USB-C", "Power delivery": "90W", Video: "2x DP, 1x HDMI", Ports: "Gigabit Ethernet, 4x USB", Warranty: "3 years" }, photo: "usb-dock" },

  // Power
  { sku: "HN-UP-APC-SMT1500", category: "power", brand: "APC", name: "Smart-UPS 1500VA LCD", shortDescription: "Line-interactive UPS protecting servers and network gear from outages.", price: 8999, specs: { Capacity: "1500VA / 1000W", Topology: "Line-interactive", Outlets: "8x IEC C13", Management: "SmartConnect, USB", Warranty: "3 years" } },
  { sku: "HN-UP-APC-BX750", category: "power", brand: "APC", name: "Back-UPS 750VA", shortDescription: "Desktop UPS for workstations during short power interruptions.", price: 1599, specs: { Capacity: "750VA / 410W", Outlets: "6 (battery + surge)", Runtime: "~10 min at half load", Warranty: "2 years" } },

  // Software
  { sku: "HN-SW-MS-365BP", category: "software", brand: "Microsoft", name: "Microsoft 365 Business Premium (1 year)", shortDescription: "Office apps, Teams, Exchange and advanced security, per user per year.", price: 3999, specs: { Term: "12 months", Licence: "Per user", Includes: "Word, Excel, Outlook, Teams, Intune, Defender", Installs: "Up to 5 PCs/Macs + 5 tablets + 5 phones" }, photo: "software" },
  { sku: "HN-SW-ESET-EPP5", category: "software", brand: "ESET", name: "ESET PROTECT Entry (5 seats, 1 year)", shortDescription: "Centrally-managed endpoint protection for small teams.", price: 2299, specs: { Term: "12 months", Seats: "5 devices", Platforms: "Windows, macOS, Linux, Android", Console: "Cloud or on-premises" }, photo: "security" },
];

export const SEED_USERS = [
  { email: "officer@ict.gov.sb", name: "Demo ICT Officer", role: "OFFICER" as const, department: "ICT Services Department", position: "ICT Officer" },
  { email: "approver@ict.gov.sb", name: "Demo Approving Officer", role: "APPROVER" as const, department: "ICT Services Department", position: "Director, ICT Services" },
  { email: "admin@exceed.com.sb", name: "Demo Exceed Administrator", role: "ADMIN" as const, department: "Exceed Enterprise Limited", position: "Procurement Manager" },
];
