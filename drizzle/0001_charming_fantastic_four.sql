CREATE TABLE `activityLog` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`action` varchar(100) NOT NULL,
	`entityType` varchar(50) NOT NULL,
	`entityId` int,
	`details` json,
	`ipAddress` varchar(45),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `activityLog_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `customers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`idNumber` varchar(20) NOT NULL,
	`nationalId` varchar(20),
	`salary` decimal(12,2),
	`obligations` decimal(12,2) DEFAULT '0',
	`employmentStatus` enum('employed','self_employed','unemployed'),
	`employmentType` varchar(100),
	`address` text,
	`city` varchar(100),
	`creditScore` int,
	`previousLoans` int DEFAULT 0,
	`totalPreviousFinancing` decimal(12,2) DEFAULT '0',
	`totalCurrentFinancing` decimal(12,2) DEFAULT '0',
	`isEligible` boolean DEFAULT false,
	`eligibilityScore` decimal(5,2) DEFAULT '0',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `customers_id` PRIMARY KEY(`id`),
	CONSTRAINT `customers_idNumber_unique` UNIQUE(`idNumber`)
);
--> statement-breakpoint
CREATE TABLE `inquiries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`officeId` int NOT NULL,
	`customerId` int NOT NULL,
	`inquiryNumber` varchar(50) NOT NULL,
	`idNumber` varchar(20) NOT NULL,
	`status` enum('pending','data_found','data_not_found','invoice_created','payment_pending','paid','report_issued') NOT NULL DEFAULT 'pending',
	`dataFound` boolean DEFAULT false,
	`invoiceId` int,
	`reportId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`completedAt` timestamp,
	CONSTRAINT `inquiries_id` PRIMARY KEY(`id`),
	CONSTRAINT `inquiries_inquiryNumber_unique` UNIQUE(`inquiryNumber`)
);
--> statement-breakpoint
CREATE TABLE `installmentRequests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`customerId` int NOT NULL,
	`requestNumber` varchar(50) NOT NULL,
	`loanAmount` decimal(12,2) NOT NULL,
	`requestedPeriod` int NOT NULL,
	`purpose` varchar(255),
	`status` enum('pending','under_review','offers_received','accepted','rejected','completed','cancelled') NOT NULL DEFAULT 'pending',
	`eligibilityStatus` enum('eligible','ineligible','pending_review') DEFAULT 'pending_review',
	`eligibilityScore` decimal(5,2),
	`selectedOfficeId` int,
	`selectedOfferId` int,
	`rejectionReason` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`completedAt` timestamp,
	CONSTRAINT `installmentRequests_id` PRIMARY KEY(`id`),
	CONSTRAINT `installmentRequests_requestNumber_unique` UNIQUE(`requestNumber`)
);
--> statement-breakpoint
CREATE TABLE `invoices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`inquiryId` int NOT NULL,
	`invoiceNumber` varchar(50) NOT NULL,
	`officeId` int NOT NULL,
	`customerId` int NOT NULL,
	`amount` decimal(12,2) NOT NULL,
	`inquiryFee` decimal(12,2) NOT NULL,
	`tax` decimal(12,2) DEFAULT '0',
	`totalAmount` decimal(12,2) NOT NULL,
	`paymentMethod` enum('bank_transfer','credit_card','debit_card','cash'),
	`paymentStatus` enum('pending','paid','failed','cancelled') NOT NULL DEFAULT 'pending',
	`paidAt` timestamp,
	`dueDate` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `invoices_id` PRIMARY KEY(`id`),
	CONSTRAINT `invoices_invoiceNumber_unique` UNIQUE(`invoiceNumber`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`type` enum('request_received','offer_received','offer_accepted','offer_rejected','request_approved','request_rejected','payment_received','report_issued','inquiry_completed','office_approved','office_rejected') NOT NULL,
	`title` varchar(255) NOT NULL,
	`message` text NOT NULL,
	`relatedId` int,
	`relatedType` varchar(50),
	`isRead` boolean DEFAULT false,
	`readAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `offers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`requestId` int NOT NULL,
	`officeId` int NOT NULL,
	`offerNumber` varchar(50) NOT NULL,
	`monthlyInstallment` decimal(12,2) NOT NULL,
	`installmentPeriod` int NOT NULL,
	`interestRate` decimal(5,2) NOT NULL,
	`totalAmount` decimal(12,2) NOT NULL,
	`totalInterest` decimal(12,2) NOT NULL,
	`status` enum('pending','accepted','rejected','expired') NOT NULL DEFAULT 'pending',
	`acceptedAt` timestamp,
	`rejectedAt` timestamp,
	`rejectionReason` text,
	`expiresAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `offers_id` PRIMARY KEY(`id`),
	CONSTRAINT `offers_offerNumber_unique` UNIQUE(`offerNumber`)
);
--> statement-breakpoint
CREATE TABLE `offices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`companyName` varchar(255) NOT NULL,
	`commercialRegistration` varchar(50) NOT NULL,
	`taxId` varchar(50),
	`email` varchar(320) NOT NULL,
	`phone` varchar(20) NOT NULL,
	`address` text,
	`city` varchar(100),
	`bankAccount` varchar(50),
	`bankName` varchar(100),
	`status` enum('pending','approved','rejected','suspended') NOT NULL DEFAULT 'pending',
	`approvedAt` timestamp,
	`approvedBy` int,
	`rejectionReason` text,
	`activationCode` varchar(50),
	`isActivated` boolean DEFAULT false,
	`activatedAt` timestamp,
	`interestRateRange` json,
	`maxLoanAmount` decimal(12,2),
	`minLoanAmount` decimal(12,2),
	`maxInstallmentPeriod` int,
	`minInstallmentPeriod` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `offices_id` PRIMARY KEY(`id`),
	CONSTRAINT `offices_commercialRegistration_unique` UNIQUE(`commercialRegistration`)
);
--> statement-breakpoint
CREATE TABLE `reports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`customerId` int NOT NULL,
	`reportNumber` varchar(50) NOT NULL,
	`reportType` enum('comprehensive','inquiry') DEFAULT 'comprehensive',
	`totalContracts` int DEFAULT 0,
	`totalPreviousFinancing` decimal(12,2) DEFAULT '0',
	`totalCurrentFinancing` decimal(12,2) DEFAULT '0',
	`totalFinancing` decimal(12,2) DEFAULT '0',
	`complianceStatus` enum('compliant','non_compliant','pending') DEFAULT 'pending',
	`reportData` json,
	`issuedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `reports_id` PRIMARY KEY(`id`),
	CONSTRAINT `reports_reportNumber_unique` UNIQUE(`reportNumber`)
);
--> statement-breakpoint
CREATE TABLE `requestDistribution` (
	`id` int AUTO_INCREMENT NOT NULL,
	`requestId` int NOT NULL,
	`officeId` int NOT NULL,
	`sentAt` timestamp NOT NULL DEFAULT (now()),
	`viewedAt` timestamp,
	`responseStatus` enum('pending','viewed','offered','rejected') DEFAULT 'pending',
	CONSTRAINT `requestDistribution_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(100) NOT NULL,
	`value` text,
	`description` text,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `settings_key_unique` UNIQUE(`key`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('customer','office','admin') NOT NULL DEFAULT 'customer';--> statement-breakpoint
ALTER TABLE `users` ADD `phone` varchar(20);--> statement-breakpoint
ALTER TABLE `users` ADD `isActive` boolean DEFAULT true NOT NULL;