import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function formatDate(d: Date): string {
  return d.toISOString().split("T")[0];
}

function addDays(base: Date, days: number): Date {
  const copy = new Date(base);
  copy.setDate(copy.getDate() + days);
  return copy;
}

async function main() {
  console.log("Resetting existing data...");
  await prisma.gateLog.deleteMany();
  await prisma.leaveRequest.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.attendanceRecord.deleteMany();
  await prisma.messOptOut.deleteMany();
  await prisma.messRating.deleteMany();
  await prisma.messMenu.deleteMany();
  await prisma.feeRecord.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.bed.deleteMany();
  await prisma.room.deleteMany();
  await prisma.hostelBlock.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("demo123", 10);

  console.log("Creating staff and parent accounts...");
  const warden = await prisma.user.create({
    data: {
      email: "warden@campus.edu",
      passwordHash,
      name: "Dr. Rajesh Sharma",
      phone: "+91 98201 44100",
      role: "WARDEN",
    },
  });

  const security = await prisma.user.create({
    data: {
      email: "security@campus.edu",
      passwordHash,
      name: "Vikram Singh",
      phone: "+91 98201 44200",
      role: "SECURITY",
    },
  });

  const mainParent = await prisma.user.create({
    data: {
      email: "parent@campus.edu",
      passwordHash,
      name: "Suresh Verma",
      phone: "+91 98111 23456",
      role: "PARENT",
    },
  });

  const extraParents = await Promise.all([
    prisma.user.create({
      data: {
        email: "mehta.parent@campus.edu",
        passwordHash,
        name: "Kavita Mehta",
        phone: "+91 98112 34567",
        role: "PARENT",
      },
    }),
    prisma.user.create({
      data: {
        email: "iyer.parent@campus.edu",
        passwordHash,
        name: "Raghavan Iyer",
        phone: "+91 98450 11223",
        role: "PARENT",
      },
    }),
    prisma.user.create({
      data: {
        email: "kapoor.parent@campus.edu",
        passwordHash,
        name: "Neha Kapoor",
        phone: "+91 99100 77889",
        role: "PARENT",
      },
    }),
  ]);

  console.log("Creating hostel blocks, rooms, and beds...");
  const blockA = await prisma.hostelBlock.create({
    data: {
      name: "Aryabhata Block A",
      code: "BLK-A",
      gender: "Boys",
      totalFloors: 3,
      wardenName: "Dr. Rajesh Sharma",
    },
  });

  const blockB = await prisma.hostelBlock.create({
    data: {
      name: "Gargi Block B",
      code: "BLK-B",
      gender: "Girls",
      totalFloors: 3,
      wardenName: "Prof. Meera Nair",
    },
  });

  const roomSpecs = [
    // Block A (6 rooms)
    { blockId: blockA.id, roomNumber: "A-101", floor: 1, capacity: 2, roomType: "Double", status: "ACTIVE" },
    { blockId: blockA.id, roomNumber: "A-102", floor: 1, capacity: 2, roomType: "Double", status: "ACTIVE" },
    { blockId: blockA.id, roomNumber: "A-201", floor: 2, capacity: 3, roomType: "Triple", status: "ACTIVE" },
    { blockId: blockA.id, roomNumber: "A-202", floor: 2, capacity: 2, roomType: "Double", status: "ACTIVE" },
    { blockId: blockA.id, roomNumber: "A-301", floor: 3, capacity: 2, roomType: "Double", status: "ACTIVE" },
    { blockId: blockA.id, roomNumber: "A-302", floor: 3, capacity: 1, roomType: "Single", status: "ACTIVE" },
    // Block B (6 rooms)
    { blockId: blockB.id, roomNumber: "B-101", floor: 1, capacity: 2, roomType: "Double", status: "ACTIVE" },
    { blockId: blockB.id, roomNumber: "B-102", floor: 1, capacity: 2, roomType: "Double", status: "ACTIVE" },
    { blockId: blockB.id, roomNumber: "B-201", floor: 2, capacity: 3, roomType: "Triple", status: "ACTIVE" },
    { blockId: blockB.id, roomNumber: "B-202", floor: 2, capacity: 2, roomType: "Double", status: "ACTIVE" },
    { blockId: blockB.id, roomNumber: "B-301", floor: 3, capacity: 2, roomType: "Double", status: "ACTIVE" },
    { blockId: blockB.id, roomNumber: "B-302", floor: 3, capacity: 2, roomType: "Double", status: "MAINTENANCE" },
  ];

  const allBeds: { id: string; roomNumber: string; bedNumber: string; blockCode: string }[] = [];

  for (const spec of roomSpecs) {
    const room = await prisma.room.create({ data: spec });
    for (let i = 1; i <= spec.capacity; i++) {
      const bed = await prisma.bed.create({
        data: {
          roomId: room.id,
          bedNumber: `B${i}`,
          isOccupied: false,
        },
      });
      allBeds.push({
        id: bed.id,
        roomNumber: room.roomNumber,
        bedNumber: bed.bedNumber,
        blockCode: spec.blockId === blockA.id ? "BLK-A" : "BLK-B",
      });
    }
  }

  console.log("Creating 16 students and assigning beds...");
  const studentsSeed = [
    // Block A students (8 boys)
    {
      email: "student@campus.edu",
      name: "Aarav Verma",
      phone: "+91 98765 43210",
      rollNumber: "SB2026001",
      smartIdCode: "SBID-2026-001",
      department: "B.Tech Computer Science",
      year: 2,
      parentId: mainParent.id,
      emergencyContact: "+91 98111 23456",
      roomNumber: "A-101",
      bedNumber: "B1",
      campusStatus: "ON_CAMPUS",
    },
    {
      email: "rohan.mehta@campus.edu",
      name: "Rohan Mehta",
      phone: "+91 98765 43211",
      rollNumber: "SB2026002",
      smartIdCode: "SBID-2026-002",
      department: "B.Tech Electronics",
      year: 2,
      parentId: extraParents[0].id,
      emergencyContact: "+91 98112 34567",
      roomNumber: "A-101",
      bedNumber: "B2",
      campusStatus: "ON_CAMPUS",
    },
    {
      email: "kabir.joshi@campus.edu",
      name: "Kabir Joshi",
      phone: "+91 98765 43212",
      rollNumber: "SB2026003",
      smartIdCode: "SBID-2026-003",
      department: "B.Tech Mechanical",
      year: 3,
      parentId: extraParents[1].id,
      emergencyContact: "+91 98450 11223",
      roomNumber: "A-102",
      bedNumber: "B1",
      campusStatus: "OUT_ON_LEAVE",
    },
    {
      email: "vihaan.nair@campus.edu",
      name: "Vihaan Nair",
      phone: "+91 98765 43213",
      rollNumber: "SB2026004",
      smartIdCode: "SBID-2026-004",
      department: "B.Tech AI & Data Science",
      year: 1,
      parentId: extraParents[2].id,
      emergencyContact: "+91 99100 77889",
      roomNumber: "A-201",
      bedNumber: "B1",
      campusStatus: "ON_CAMPUS",
    },
    {
      email: "aditya.rao@campus.edu",
      name: "Aditya Rao",
      phone: "+91 98765 43214",
      rollNumber: "SB2026005",
      smartIdCode: "SBID-2026-005",
      department: "B.Tech Computer Science",
      year: 2,
      parentId: extraParents[0].id,
      emergencyContact: "+91 98112 34567",
      roomNumber: "A-201",
      bedNumber: "B2",
      campusStatus: "ON_CAMPUS",
    },
    {
      email: "dev.malhotra@campus.edu",
      name: "Dev Malhotra",
      phone: "+91 98765 43215",
      rollNumber: "SB2026006",
      smartIdCode: "SBID-2026-006",
      department: "BBA Analytics",
      year: 3,
      parentId: extraParents[1].id,
      emergencyContact: "+91 98450 11223",
      roomNumber: "A-202",
      bedNumber: "B1",
      campusStatus: "ON_CAMPUS",
    },
    {
      email: "siddharth.das@campus.edu",
      name: "Siddharth Das",
      phone: "+91 98765 43216",
      rollNumber: "SB2026007",
      smartIdCode: "SBID-2026-007",
      department: "B.Tech Civil",
      year: 4,
      parentId: extraParents[2].id,
      emergencyContact: "+91 99100 77889",
      roomNumber: "A-301",
      bedNumber: "B1",
      campusStatus: "ON_CAMPUS",
    },
    {
      email: "arjun.bhat@campus.edu",
      name: "Arjun Bhat",
      phone: "+91 98765 43217",
      rollNumber: "SB2026008",
      smartIdCode: "SBID-2026-008",
      department: "M.Tech Robotics",
      year: 1,
      parentId: extraParents[0].id,
      emergencyContact: "+91 98112 34567",
      roomNumber: "A-302",
      bedNumber: "B1",
      campusStatus: "ON_CAMPUS",
    },
    // Block B students (8 girls)
    {
      email: "ananya.verma@campus.edu",
      name: "Ananya Verma",
      phone: "+91 98765 43218",
      rollNumber: "SB2026009",
      smartIdCode: "SBID-2026-009",
      department: "B.Tech Computer Science",
      year: 1,
      parentId: mainParent.id,
      emergencyContact: "+91 98111 23456",
      roomNumber: "B-101",
      bedNumber: "B1",
      campusStatus: "ON_CAMPUS",
    },
    {
      email: "diya.iyer@campus.edu",
      name: "Diya Iyer",
      phone: "+91 98765 43219",
      rollNumber: "SB2026010",
      smartIdCode: "SBID-2026-010",
      department: "B.Des Product Design",
      year: 2,
      parentId: extraParents[1].id,
      emergencyContact: "+91 98450 11223",
      roomNumber: "B-101",
      bedNumber: "B2",
      campusStatus: "ON_CAMPUS",
    },
    {
      email: "ishita.kapoor@campus.edu",
      name: "Ishita Kapoor",
      phone: "+91 98765 43220",
      rollNumber: "SB2026011",
      smartIdCode: "SBID-2026-011",
      department: "B.Tech Biotechnology",
      year: 3,
      parentId: extraParents[2].id,
      emergencyContact: "+91 99100 77889",
      roomNumber: "B-102",
      bedNumber: "B1",
      campusStatus: "OUT_ON_LEAVE",
    },
    {
      email: "meera.krishnan@campus.edu",
      name: "Meera Krishnan",
      phone: "+91 98765 43221",
      rollNumber: "SB2026012",
      smartIdCode: "SBID-2026-012",
      department: "B.Tech AI & Data Science",
      year: 2,
      parentId: extraParents[1].id,
      emergencyContact: "+91 98450 11223",
      roomNumber: "B-201",
      bedNumber: "B1",
      campusStatus: "ON_CAMPUS",
    },
    {
      email: "tanya.bose@campus.edu",
      name: "Tanya Bose",
      phone: "+91 98765 43222",
      rollNumber: "SB2026013",
      smartIdCode: "SBID-2026-013",
      department: "B.Tech Electronics",
      year: 2,
      parentId: extraParents[2].id,
      emergencyContact: "+91 99100 77889",
      roomNumber: "B-201",
      bedNumber: "B2",
      campusStatus: "ON_CAMPUS",
    },
    {
      email: "riya.kulkarni@campus.edu",
      name: "Riya Kulkarni",
      phone: "+91 98765 43223",
      rollNumber: "SB2026014",
      smartIdCode: "SBID-2026-014",
      department: "MBA Tech",
      year: 1,
      parentId: extraParents[0].id,
      emergencyContact: "+91 98112 34567",
      roomNumber: "B-202",
      bedNumber: "B1",
      campusStatus: "ON_CAMPUS",
    },
    {
      email: "saanvi.patel@campus.edu",
      name: "Saanvi Patel",
      phone: "+91 98765 43224",
      rollNumber: "SB2026015",
      smartIdCode: "SBID-2026-015",
      department: "B.Tech Computer Science",
      year: 4,
      parentId: extraParents[1].id,
      emergencyContact: "+91 98450 11223",
      roomNumber: "B-301",
      bedNumber: "B1",
      campusStatus: "ON_CAMPUS",
    },
    {
      email: "naina.saxena@campus.edu",
      name: "Naina Saxena",
      phone: "+91 98765 43225",
      rollNumber: "SB2026016",
      smartIdCode: "SBID-2026-016",
      department: "B.Tech Information Tech",
      year: 3,
      parentId: extraParents[2].id,
      emergencyContact: "+91 99100 77889",
      roomNumber: "B-301",
      bedNumber: "B2",
      campusStatus: "ON_CAMPUS",
    },
  ];

  const createdStudents: { id: string; name: string; rollNumber: string; campusStatus: string }[] = [];

  for (const s of studentsSeed) {
    const bed = allBeds.find((b) => b.roomNumber === s.roomNumber && b.bedNumber === s.bedNumber);
    const user = await prisma.user.create({
      data: {
        email: s.email,
        passwordHash,
        name: s.name,
        phone: s.phone,
        role: "STUDENT",
      },
    });
    if (bed) {
      await prisma.bed.update({
        where: { id: bed.id },
        data: { isOccupied: true },
      });
    }
    const profile = await prisma.studentProfile.create({
      data: {
        userId: user.id,
        rollNumber: s.rollNumber,
        smartIdCode: s.smartIdCode,
        department: s.department,
        year: s.year,
        bedId: bed?.id ?? null,
        parentId: s.parentId,
        campusStatus: s.campusStatus,
        emergencyContact: s.emergencyContact,
      },
    });
    createdStudents.push({
      id: profile.id,
      name: s.name,
      rollNumber: s.rollNumber,
      campusStatus: s.campusStatus,
    });
  }

  const now = new Date();
  const aarav = createdStudents[0];
  const rohan = createdStudents[1];
  const kabir = createdStudents[2];
  const vihaan = createdStudents[3];
  const ananya = createdStudents[8];
  const diya = createdStudents[9];
  const ishita = createdStudents[10];

  console.log("Creating leave requests & gate logs...");
  const aaravApprovedLeave = await prisma.leaveRequest.create({
    data: {
      studentId: aarav.id,
      leaveType: "DAY_OUT",
      reason: "Tech Summit & Hackathon mentoring at Indiranagar",
      destination: "Koramangala / Indiranagar, Bengaluru",
      departureAt: addDays(now, 0),
      returnAt: addDays(now, 1),
      parentStatus: "APPROVED",
      parentRemarks: "Be back before curfew.",
      parentActionAt: addDays(now, -1),
      wardenStatus: "APPROVED",
      wardenRemarks: "Approved for academic event.",
      wardenActionAt: addDays(now, -1),
      status: "APPROVED",
      gatePassCode: "GP-2026-8841",
    },
  });

  await prisma.leaveRequest.create({
    data: {
      studentId: aarav.id,
      leaveType: "HOME_LEAVE",
      reason: "Sister's convocation ceremony at home",
      destination: "Pune, Maharashtra",
      departureAt: addDays(now, 4),
      returnAt: addDays(now, 7),
      parentStatus: "PENDING",
      wardenStatus: "PENDING",
      status: "PENDING_PARENT",
    },
  });

  await prisma.leaveRequest.create({
    data: {
      studentId: aarav.id,
      leaveType: "DAY_OUT",
      reason: "Orthodontist follow-up appointment",
      destination: "Apollo Clinic, MG Road",
      departureAt: addDays(now, 2),
      returnAt: addDays(now, 2),
      parentStatus: "APPROVED",
      parentRemarks: "Approved, share clinic bill later.",
      parentActionAt: addDays(now, 0),
      wardenStatus: "PENDING",
      status: "PENDING_WARDEN",
    },
  });

  const aaravCompletedLeave = await prisma.leaveRequest.create({
    data: {
      studentId: aarav.id,
      leaveType: "HOME_LEAVE",
      reason: "Weekend family visit",
      destination: "Pune, Maharashtra",
      departureAt: addDays(now, -10),
      returnAt: addDays(now, -8),
      parentStatus: "APPROVED",
      parentRemarks: "Safe travels.",
      parentActionAt: addDays(now, -11),
      wardenStatus: "APPROVED",
      wardenRemarks: "Approved.",
      wardenActionAt: addDays(now, -11),
      status: "COMPLETED",
      gatePassCode: "GP-2026-4120",
    },
  });

  const kabirActiveLeave = await prisma.leaveRequest.create({
    data: {
      studentId: kabir.id,
      leaveType: "HOME_LEAVE",
      reason: "Family wedding in Jaipur",
      destination: "Jaipur, Rajasthan",
      departureAt: addDays(now, -1),
      returnAt: addDays(now, 3),
      parentStatus: "APPROVED",
      parentRemarks: "Attending cousin's wedding.",
      parentActionAt: addDays(now, -2),
      wardenStatus: "APPROVED",
      wardenRemarks: "Approved for 4 days.",
      wardenActionAt: addDays(now, -2),
      status: "APPROVED",
      gatePassCode: "GP-2026-7712",
    },
  });

  const ishitaActiveLeave = await prisma.leaveRequest.create({
    data: {
      studentId: ishita.id,
      leaveType: "HOME_LEAVE",
      reason: "Medical checkup & home rest",
      destination: "Delhi NCR",
      departureAt: addDays(now, -2),
      returnAt: addDays(now, 2),
      parentStatus: "APPROVED",
      parentRemarks: "Take care.",
      parentActionAt: addDays(now, -3),
      wardenStatus: "APPROVED",
      wardenRemarks: "Approved with medical note.",
      wardenActionAt: addDays(now, -3),
      status: "APPROVED",
      gatePassCode: "GP-2026-9034",
    },
  });

  await prisma.leaveRequest.create({
    data: {
      studentId: rohan.id,
      leaveType: "DAY_OUT",
      reason: "Project hardware purchase at SP Road",
      destination: "SP Road Electronics Market",
      departureAt: addDays(now, 1),
      returnAt: addDays(now, 1),
      parentStatus: "APPROVED",
      parentRemarks: "Approved.",
      parentActionAt: addDays(now, 0),
      wardenStatus: "PENDING",
      status: "PENDING_WARDEN",
    },
  });

  await prisma.leaveRequest.create({
    data: {
      studentId: ananya.id,
      leaveType: "DAY_OUT",
      reason: "Book fair & library visit with batchmates",
      destination: "Church Street, Bengaluru",
      departureAt: addDays(now, 2),
      returnAt: addDays(now, 2),
      parentStatus: "PENDING",
      wardenStatus: "PENDING",
      status: "PENDING_PARENT",
    },
  });

  await prisma.leaveRequest.create({
    data: {
      studentId: diya.id,
      leaveType: "EMERGENCY",
      reason: "Urgent passport renewal appointment",
      destination: "Koramangala PSK",
      departureAt: addDays(now, 1),
      returnAt: addDays(now, 1),
      parentStatus: "APPROVED",
      parentRemarks: "Carry all original documents.",
      parentActionAt: addDays(now, 0),
      wardenStatus: "PENDING",
      status: "PENDING_WARDEN",
    },
  });

  await prisma.leaveRequest.create({
    data: {
      studentId: vihaan.id,
      leaveType: "DAY_OUT",
      reason: "Late night concert",
      destination: "Palace Grounds",
      departureAt: addDays(now, -4),
      returnAt: addDays(now, -3),
      parentStatus: "APPROVED",
      parentRemarks: "Approved.",
      parentActionAt: addDays(now, -5),
      wardenStatus: "REJECTED",
      wardenRemarks: "Past 10 PM curfew without faculty escort.",
      wardenActionAt: addDays(now, -5),
      status: "REJECTED",
    },
  });

  await prisma.gateLog.createMany({
    data: [
      {
        studentId: aarav.id,
        leaveRequestId: aaravCompletedLeave.id,
        action: "CHECK_OUT",
        verifiedById: security.id,
        passCodeUsed: "GP-2026-4120",
        remarks: "Main Gate 1 exit verified",
        timestamp: addDays(now, -10),
      },
      {
        studentId: aarav.id,
        leaveRequestId: aaravCompletedLeave.id,
        action: "CHECK_IN",
        verifiedById: security.id,
        passCodeUsed: "GP-2026-4120",
        remarks: "Returned on time",
        timestamp: addDays(now, -8),
      },
      {
        studentId: kabir.id,
        leaveRequestId: kabirActiveLeave.id,
        action: "CHECK_OUT",
        verifiedById: security.id,
        passCodeUsed: "GP-2026-7712",
        remarks: "Boarded airport cab from Gate 1",
        timestamp: addDays(now, -1),
      },
      {
        studentId: ishita.id,
        leaveRequestId: ishitaActiveLeave.id,
        action: "CHECK_OUT",
        verifiedById: security.id,
        passCodeUsed: "GP-2026-9034",
        remarks: "Parent picked up at Main Gate",
        timestamp: addDays(now, -2),
      },
    ],
  });

  console.log("Creating maintenance complaints...");
  await prisma.complaint.createMany({
    data: [
      {
        ticketCode: "TKT-1001",
        studentId: aarav.id,
        category: "WIFI",
        title: "Wi-Fi router dropping packets in A-101",
        description: "5GHz access point near Room A-101 disconnects every 20 minutes after 8 PM.",
        priority: "HIGH",
        status: "IN_PROGRESS",
        assignedStaff: "Ramesh (IT Network)",
        wardenNotes: "Replacing ceiling AP firmware tonight.",
      },
      {
        ticketCode: "TKT-1002",
        studentId: aarav.id,
        category: "ELECTRICAL",
        title: "Study desk LED lamp flickering",
        description: "Desk B1 overhead tube light flickers continuously.",
        priority: "MEDIUM",
        status: "OPEN",
      },
      {
        ticketCode: "TKT-1003",
        studentId: aarav.id,
        category: "HOUSEKEEPING",
        title: "Balcony screen mesh tear",
        description: "Mosquito mesh on window needs patching.",
        priority: "LOW",
        status: "RESOLVED",
        assignedStaff: "Suresh Kumar (Maintenance)",
        wardenNotes: "Mesh replaced and verified.",
      },
      {
        ticketCode: "TKT-1004",
        studentId: rohan.id,
        category: "PLUMBING",
        title: "Washbasin tap leaking in A-101",
        description: "Hot water tap drips steadily even when tightly shut.",
        priority: "MEDIUM",
        status: "OPEN",
      },
      {
        ticketCode: "TKT-1005",
        studentId: diya.id,
        category: "ELECTRICAL",
        title: "Geyser tripped MCB on 1st floor B-101",
        description: "Bathroom water heater trips the switch within 2 minutes.",
        priority: "HIGH",
        status: "IN_PROGRESS",
        assignedStaff: "Mahesh (Electrician)",
        wardenNotes: "Thermostat inspection scheduled.",
      },
      {
        ticketCode: "TKT-1006",
        studentId: ananya.id,
        category: "HOUSEKEEPING",
        title: "Corridor water cooler filter due",
        description: "Water dispenser indicator on Block B Floor 1 shows red filter alert.",
        priority: "MEDIUM",
        status: "OPEN",
      },
      {
        ticketCode: "TKT-1007",
        studentId: vihaan.id,
        category: "OTHER",
        title: "Wardrobe lock jammed in A-201",
        description: "Bed B1 cupboard latch is stuck and key won't turn.",
        priority: "LOW",
        status: "RESOLVED",
        assignedStaff: "Kiran (Carpenter)",
        wardenNotes: "New lock cylinder installed.",
      },
    ],
  });

  console.log("Creating attendance history (last 10 days)...");
  const attendanceRows: {
    studentId: string;
    date: string;
    status: string;
    markedById: string;
  }[] = [];

  for (let dayOffset = 9; dayOffset >= 0; dayOffset--) {
    const dateStr = formatDate(addDays(now, -dayOffset));
    createdStudents.forEach((s, idx) => {
      let status = "PRESENT";
      if (dayOffset === 0 && s.campusStatus === "OUT_ON_LEAVE") {
        status = "ON_LEAVE";
      } else if ((idx + dayOffset) % 13 === 0) {
        status = "ABSENT";
      } else if ((idx === 2 || idx === 10) && dayOffset <= 2) {
        status = "ON_LEAVE";
      }
      attendanceRows.push({
        studentId: s.id,
        date: dateStr,
        status,
        markedById: warden.id,
      });
    });
  }
  await prisma.attendanceRecord.createMany({ data: attendanceRows });

  console.log("Creating weekly mess menu...");
  const days = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
  const menuByDay: Record<string, { mealType: string; items: string; timing: string; calories: number }[]> = {
    MONDAY: [
      { mealType: "BREAKFAST", items: "Masala Dosa, Sambar, Coconut Chutney, Boiled Eggs / Banana, Filter Coffee", timing: "07:30 AM - 09:30 AM", calories: 580 },
      { mealType: "LUNCH", items: "Phulka, Jeera Rice, Dal Tadka, Aloo Gobi, Curd, Green Salad", timing: "12:30 PM - 02:30 PM", calories: 760 },
      { mealType: "SNACKS", items: "Samosa, Mint Chutney, Masala Chai", timing: "04:45 PM - 05:45 PM", calories: 340 },
      { mealType: "DINNER", items: "Chapati, Steamed Rice, Paneer Butter Masala, Rajma, Gulab Jamun", timing: "07:30 PM - 09:30 PM", calories: 820 },
    ],
    TUESDAY: [
      { mealType: "BREAKFAST", items: "Aloo Paratha, Curd, Pickle, Sprouts Bowl, Tea / Milk", timing: "07:30 AM - 09:30 AM", calories: 610 },
      { mealType: "LUNCH", items: "Roti, Lemon Rice, Chole Masala, Bhindi Fry, Buttermilk", timing: "12:30 PM - 02:30 PM", calories: 740 },
      { mealType: "SNACKS", items: "Veg Sandwich, Tomato Ketchup, Cold Coffee", timing: "04:45 PM - 05:45 PM", calories: 320 },
      { mealType: "DINNER", items: "Tandoori Roti, Veg Pulao, Dal Makhani, Egg Curry / Malai Kofta", timing: "07:30 PM - 09:30 PM", calories: 800 },
    ],
    WEDNESDAY: [
      { mealType: "BREAKFAST", items: "Idli, Medu Vada, Sambar, Tomato Chutney, Cornflakes & Milk", timing: "07:30 AM - 09:30 AM", calories: 540 },
      { mealType: "LUNCH", items: "Phulka, Steamed Rice, Kadhi Pakora, Mix Veg, Papad", timing: "12:30 PM - 02:30 PM", calories: 720 },
      { mealType: "SNACKS", items: "Bhel Puri, Nimbu Pani / Lemon Tea", timing: "04:45 PM - 05:45 PM", calories: 290 },
      { mealType: "DINNER", items: "Chapati, Fried Rice, Chilli Paneer / Chicken Curry, Ice Cream", timing: "07:30 PM - 09:30 PM", calories: 850 },
    ],
    THURSDAY: [
      { mealType: "BREAKFAST", items: "Poha with Sev, Jalebi, Bread Butter Jam, Omelette, Tea", timing: "07:30 AM - 09:30 AM", calories: 590 },
      { mealType: "LUNCH", items: "Roti, Plain Rice, Dal Fry, Baingan Bharta, Boondi Raita", timing: "12:30 PM - 02:30 PM", calories: 710 },
      { mealType: "SNACKS", items: "Bread Pakora, Tamarind Chutney, Ginger Tea", timing: "04:45 PM - 05:45 PM", calories: 360 },
      { mealType: "DINNER", items: "Phulka, Veg Biryani, Mirchi Ka Salan, Onion Raita, Fruit Custard", timing: "07:30 PM - 09:30 PM", calories: 810 },
    ],
    FRIDAY: [
      { mealType: "BREAKFAST", items: "Chole Bhature, Fresh Fruit Bowl, Milk / Coffee", timing: "07:30 AM - 09:30 AM", calories: 670 },
      { mealType: "LUNCH", items: "Chapati, Curd Rice, Sambhar, Beans Poriyal, Fryums", timing: "12:30 PM - 02:30 PM", calories: 730 },
      { mealType: "SNACKS", items: "Aloo Tikki Chaat, Iced Tea", timing: "04:45 PM - 05:45 PM", calories: 330 },
      { mealType: "DINNER", items: "Butter Naan, Jeera Rice, Kadai Paneer, Dal Tadka, Rasmalai", timing: "07:30 PM - 09:30 PM", calories: 840 },
    ],
    SATURDAY: [
      { mealType: "BREAKFAST", items: "Uttapam, Chutney, Upma, Boiled Eggs, Hot Chocolate / Tea", timing: "08:00 AM - 10:00 AM", calories: 560 },
      { mealType: "LUNCH", items: "Phulka, Khichdi, Kadhi, Aloo Matar, Roasted Papad", timing: "12:30 PM - 02:30 PM", calories: 700 },
      { mealType: "SNACKS", items: "Masala Maggi / Veg Puff, Coffee", timing: "04:45 PM - 05:45 PM", calories: 350 },
      { mealType: "DINNER", items: "Chapati, Pulao, Palak Paneer, Moong Dal, Brownie", timing: "07:30 PM - 09:30 PM", calories: 810 },
    ],
    SUNDAY: [
      { mealType: "BREAKFAST", items: "Poori Bhaji, Halwa, Cornflakes, Fresh Watermelon, Filter Coffee", timing: "08:00 AM - 10:30 AM", calories: 680 },
      { mealType: "LUNCH", items: "Special Hyderabadi Veg / Chicken Dum Biryani, Raita, Shahi Tukda", timing: "12:30 PM - 02:30 PM", calories: 880 },
      { mealType: "SNACKS", items: "Crispy Corn, Peri-Peri Fries, Mint Lemonade", timing: "04:45 PM - 05:45 PM", calories: 340 },
      { mealType: "DINNER", items: "Light Phulka, Tomato Soup, Dal Rice, Aloo Jeera", timing: "07:30 PM - 09:30 PM", calories: 640 },
    ],
  };

  for (const day of days) {
    for (const m of menuByDay[day]) {
      await prisma.messMenu.create({
        data: {
          dayOfWeek: day,
          mealType: m.mealType,
          items: m.items,
          timing: m.timing,
          calories: m.calories,
        },
      });
    }
  }

  const todayStr = formatDate(now);
  await prisma.messOptOut.createMany({
    data: [
      { studentId: aarav.id, date: todayStr, mealType: "BREAKFAST", optedIn: true },
      { studentId: aarav.id, date: todayStr, mealType: "LUNCH", optedIn: true },
      { studentId: aarav.id, date: todayStr, mealType: "SNACKS", optedIn: false },
      { studentId: aarav.id, date: todayStr, mealType: "DINNER", optedIn: true },
    ],
  });

  await prisma.messRating.createMany({
    data: [
      { studentId: aarav.id, date: todayStr, mealType: "BREAKFAST", rating: 5, comment: "Crispy dosa and hot sambar!" },
      { studentId: rohan.id, date: todayStr, mealType: "BREAKFAST", rating: 4, comment: "Good coffee." },
    ],
  });

  console.log("Creating fee records...");
  const feeData: {
    studentId: string;
    title: string;
    semester: string;
    amount: number;
    dueDate: Date;
    status: string;
    paidAt?: Date;
    paymentMethod?: string;
    transactionId?: string;
    receiptNumber?: string;
  }[] = [];

  createdStudents.forEach((s, idx) => {
    // Spring 2026 - all paid
    feeData.push({
      studentId: s.id,
      title: "Hostel & Mess Fee — Spring 2026",
      semester: "Spring 2026",
      amount: 41000,
      dueDate: addDays(now, -150),
      status: "PAID",
      paidAt: addDays(now, -155),
      paymentMethod: idx % 2 === 0 ? "UPI" : "CARD",
      transactionId: `TXN-SPR-${202600 + idx}`,
      receiptNumber: `RCP-2026-${1000 + idx}`,
    });

    // Monsoon 2026 - mix of PAID, PENDING, OVERDUE (Aarav is PENDING so he can test Pay Now!)
    if (idx === 0) {
      feeData.push({
        studentId: s.id,
        title: "Hostel & Mess Fee — Monsoon 2026",
        semester: "Monsoon 2026",
        amount: 42500,
        dueDate: addDays(now, 10),
        status: "PENDING",
      });
    } else if (idx % 4 === 0) {
      feeData.push({
        studentId: s.id,
        title: "Hostel & Mess Fee — Monsoon 2026",
        semester: "Monsoon 2026",
        amount: 42500,
        dueDate: addDays(now, -5),
        status: "OVERDUE",
      });
    } else if (idx % 3 === 0) {
      feeData.push({
        studentId: s.id,
        title: "Hostel & Mess Fee — Monsoon 2026",
        semester: "Monsoon 2026",
        amount: 42500,
        dueDate: addDays(now, 12),
        status: "PENDING",
      });
    } else {
      feeData.push({
        studentId: s.id,
        title: "Hostel & Mess Fee — Monsoon 2026",
        semester: "Monsoon 2026",
        amount: 42500,
        dueDate: addDays(now, 10),
        status: "PAID",
        paidAt: addDays(now, -3),
        paymentMethod: "UPI",
        transactionId: `TXN-MON-${202600 + idx}`,
        receiptNumber: `RCP-2026-${2000 + idx}`,
      });
    }
  });

  await prisma.feeRecord.createMany({ data: feeData });

  console.log("Seed complete! Active pass for Aarav:", aaravApprovedLeave.gatePassCode);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
