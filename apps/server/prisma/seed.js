import bcrypt from "bcryptjs";
import dayjs from "dayjs";
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
    const passwordHash = await bcrypt.hash("password123", 10);
    await prisma.boardingLog.deleteMany();
    await prisma.payment.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.seat.deleteMany();
    await prisma.trip.deleteMany();
    await prisma.route.deleteMany();
    await prisma.bus.deleteMany();
    await prisma.stationStaff.deleteMany();
    await prisma.agency.deleteMany();
    await prisma.user.deleteMany();
    const agency = await prisma.agency.create({
        data: {
            name: "Volcano Express",
            agencyName: "Volcano Express",
            agencyCode: "VEX-001",
            tin: "TIN-100200300",
            licenseNumber: "RRA-AG-1001",
            registrationNumber: "REG-1001",
            phone: "0788000002",
            email: "agency@translink.rw",
            country: "Rwanda",
            province: "Kigali City",
            district: "Nyarugenge",
            city: "Kigali",
            address: "Nyabugogo Bus Park",
            fleetSize: 12,
            busTypes: "Coach, Minibus",
            seatCapacity: 32,
            bankName: "Bank of Kigali",
            bankAccount: "BK-001-778899",
            momoNumber: "0788000002",
            commissionRate: 8.5,
            status: "APPROVED"
        }
    });
    const admin = await prisma.user.create({
        data: {
            fullName: "System Admin",
            phone: "0788000001",
            email: "admin@translink.rw",
            passwordHash,
            role: "ADMIN",
            agencyId: agency.id
        }
    });
    const agencyUser = await prisma.user.create({
        data: {
            fullName: "Volcano Agency Owner",
            phone: "0788000002",
            email: "agency@translink.rw",
            passwordHash,
            role: "AGENCY",
            agencyId: agency.id,
            createdBy: admin.id,
            updatedBy: admin.id
        }
    });
    const passenger = await prisma.user.create({
        data: {
            fullName: "Demo Passenger",
            phone: "0788000003",
            email: "passenger@translink.rw",
            passwordHash,
            role: "PASSENGER",
            agencyId: agency.id,
            createdBy: admin.id,
            updatedBy: admin.id
        }
    });
    const staffUser = await prisma.user.create({
        data: {
            fullName: "Kigali Station Staff",
            phone: "0788000004",
            email: "staff@translink.rw",
            passwordHash,
            role: "STAFF",
            agencyId: agency.id,
            createdBy: admin.id,
            updatedBy: admin.id
        }
    });
    await prisma.stationStaff.create({
        data: {
            stationName: "Kigali Main Station",
            userId: staffUser.id
        }
    });
    await prisma.agency.update({
        where: { id: agency.id },
        data: { ownerId: agencyUser.id, createdBy: admin.id, updatedBy: admin.id }
    });
    const bus = await prisma.bus.create({
        data: {
            agencyId: agency.id,
            plateNumber: "RAB 123A",
            model: "Scania Touring",
            capacity: 32,
            driverName: "Jean Claude"
        }
    });
    const routes = await Promise.all([
        prisma.route.create({
            data: {
                agencyId: agency.id,
                origin: "Kigali",
                destination: "Huye",
                basePrice: 5000,
                distanceKm: 132
            }
        }),
        prisma.route.create({
            data: {
                agencyId: agency.id,
                origin: "Kigali",
                destination: "Rubavu",
                basePrice: 6500,
                distanceKm: 154
            }
        })
    ]);
    for (const [index, route] of routes.entries()) {
        const departureAt = dayjs().add(index + 1, "day").hour(8).minute(0).second(0).toDate();
        const arrivalAt = dayjs(departureAt).add(3 + index, "hour").toDate();
        const trip = await prisma.trip.create({
            data: {
                routeId: route.id,
                busId: bus.id,
                agencyId: agency.id,
                departureAt,
                arrivalAt,
                price: route.basePrice
            }
        });
        const seats = Array.from({ length: bus.capacity }).map((_, i) => ({
            tripId: trip.id,
            seatNumber: `S${String(i + 1).padStart(2, "0")}`
        }));
        await prisma.seat.createMany({ data: seats });
    }
    console.log("Seed completed.");
    console.log("Demo users:");
    console.log("admin: 0788000001 / password123");
    console.log("agency: 0788000002 / password123");
    console.log("passenger: 0788000003 / password123");
    console.log("staff: 0788000004 / password123");
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
