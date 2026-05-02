// ===== SECURITY BOT BY WUMPY =====
// ===== This is only for security purposes, do not use it for moderation or other tasks! =====
// ===== Developed by Wumpy, 2026 =====
// ===== Features =====
// - Anti-spam (auto-mute for 1 minute)
// - Link filter (blocks common scam domains)
// - Anti-raid (kicks accounts younger than 7 days)
// - Command system with role-based access control
// - Webhook logging for all actions and events

require("dotenv").config();
const {
    Client,
    GatewayIntentBits,
    PermissionsBitField,
    EmbedBuilder,
    WebhookClient
} = require("discord.js");

console.log("TOKEN:", process.env.BOT_TOKEN ? "✅ found" : "❌ missing");
console.log("WEBHOOK:", process.env.LOG_WEBHOOK ? "✅ found" : "❌ missing");

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildModeration,
    ]
});

// ⚙️ CONFIG from .env
const TOKEN = process.env.BOT_TOKEN;
const LOG_WEBHOOK = process.env.LOG_WEBHOOK;

// Webhook client for logging
const webhookLog = new WebhookClient({ url: LOG_WEBHOOK });

// Anti-spam
const messageMap = new Map();
const SPAM_LIMIT = 5;
const SPAM_WINDOW = 3000;
const MUTE_DURATION = 60000;

// Blocked domains
const badDomains = [
    "discord.gift",
    "discordnitro.com",
    "steamcommunity-trade.com",
    "free-nitro",
    "nitro-discord",
];

// Command prefix
const PREFIX = "!";

// ===== ROLS =====         // Set your role names here to enable role-based command access control
const ROLE_ADMIN = "";
const ROLE_STAFF = "";
const ROLE_MEMBER = "";  

// ===== HELPER =====
function hasRole(member, roleName) {
    return member.roles.cache.some(r => r.name === roleName);
}

// ===== HELPER: send log via webhook =====
async function sendLog(embed) {
    await webhookLog.send({
        username: "Security Bot Logs",
        avatarURL: "https://i.postimg.cc/Zq6FnFx3/Wumpus2024homepage.webp",
        embeds: [embed]
    }).catch(err => console.error("Webhook error:", err));
}

// ===== READY =====
client.once("clientReady", () => {
    console.log(`✅ Bot started as: ${client.user.tag}`);
    client.user.setActivity("🛡️ Securing the server", { type: 3 });
});

// ===== MESSAGE HANDLER =====
client.on("messageCreate", async (message) => {
    if (!message.guild) return;
    if (message.author.bot) return;

    // 🔗 LINK FILTER
    const msgLower = message.content.toLowerCase();
    if (badDomains.some(domain => msgLower.includes(domain))) {
        await message.delete().catch(() => {});

        const warn = await message.channel.send(
            `⚠️ ${message.author}, suspicious links are not allowed!`
        );
        setTimeout(() => warn.delete().catch(() => {}), 5000);

        const embed = new EmbedBuilder()
            .setColor("Red")
            .setTitle("🔗 Suspicious link removed")
            .addFields(
                { name: "👤 User", value: `${message.author.tag} (${message.author.id})` },
                { name: "📌 Channel", value: `${message.channel}` },
                { name: "💬 Content", value: message.content.slice(0, 200) }
            )
            .setTimestamp();
        await sendLog(embed);
        return;
    }

    // 🛡️ ANTI-SPAM
    const now = Date.now();
    const data = messageMap.get(message.author.id) || { count: 0, last: now };

    if (now - data.last < SPAM_WINDOW) {
        data.count++;
    } else {
        data.count = 1;
    }
    data.last = now;
    messageMap.set(message.author.id, data);

    if (data.count >= SPAM_LIMIT) {
        await message.delete().catch(() => {});
        await message.member.timeout(MUTE_DURATION, "Auto-mute: spam detected").catch(() => {});

        const warn = await message.channel.send(
            `🔇 ${message.author}, you have been muted for 1 minute due to spam!`
        );
        setTimeout(() => warn.delete().catch(() => {}), 5000);
        messageMap.delete(message.author.id);

        const embed = new EmbedBuilder()
            .setColor("Orange")
            .setTitle("🛡️ Spam detected - Auto mute")
            .addFields(
                { name: "👤 User", value: `${message.author.tag} (${message.author.id})` },
                { name: "📌 Channel", value: `${message.channel}` },
                { name: "⏱️ Mute duration", value: "1 minute" }
            )
            .setTimestamp();
        await sendLog(embed);
        return;
    }

    // ===== COMMANDS =====
    if (!message.content.startsWith(PREFIX)) return;

    const args = message.content.slice(PREFIX.length).trim().split(/ +/);
    const cmd = args.shift().toLowerCase();

    // ===== !help — help for members =====
    if (cmd === "help" && !message.content.startsWith("!!")) {
        const embed = new EmbedBuilder()
            .setColor("Blue")
            .setTitle("📋Orders")
            .setDescription("Orders available to all members:")
            .addFields(
                { name: "!help", value: "Show this list" },
                { name: "!reportmember @user [reason]", value: "Report a user to the staff" },
                { name: "!userinfo [@user]", value: "User information" },
            )
            .setFooter({ text: "Discord News Bot" })
            .setTimestamp();
        return message.channel.send({ embeds: [embed] });
    }

    // ===== !!help — orders for staff and admin =====
    if (cmd === "!help") {
        const isAdmin = hasRole(message.member, ROLE_ADMIN);
        const isStaff = hasRole(message.member, ROLE_STAFF);

        if (!isAdmin && !isStaff) {
            const deny = await message.reply("❌ You do not have permission to view staff commands!");
            setTimeout(() => deny.delete().catch(() => {}), 4000);
            return;
        }

        if (isAdmin) {
            const embed = new EmbedBuilder()
                .setColor("Red")
                .setTitle("👑 Admin Commands ")
                .setDescription("Full list of commands available for admins:")
                .addFields(
                    { name: "!!help", value: "Show this list" },
                    { name: "!ban @user [reason]", value: "Ban a user" },
                    { name: "!unban @user", value: "Unban a user" },
                    { name: "!addrole @user @role", value: "Add a role to a user" },
                    { name: "!unreportmember @user [reason]", value: "Report a user to the staff" },
                    { name: "!removerole @user @role", value: "Remove a role from a user" },
                    { name: "!kick @user [reason]", value: "Kick a user" },
                    { name: "!warn @user [reason]", value: "Warn a user" },
                    { name: "!clear [1-100]", value: "Delete messages in bulk" },
                    { name: "!userinfo @user", value: "Detailed user information" },
                )
                .setFooter({ text: "Discord News Admin Panel" })
                .setTimestamp();
            return message.channel.send({ embeds: [embed] });
        }

        if (isStaff) {
            const embed = new EmbedBuilder()
                .setColor("Green")
                .setTitle("🛡️ Staff Commands")
                .setDescription("Commands available for staff:")
                .addFields(
                    { name: "!!help", value: "Show this list" },
                    { name: "!warn @user [reason]", value: "Warn a user" },
                    { name: "!kick @user [reason]", value: "Kick a user" },
                    { name: "!unban @user", value: "Unban a user" },
                    { name: "!unreportmember @user [reason]", value: "Report a user to the staff" },
                    { name: "!unreport @user", value: "Remove a report from a user" },
                    { name: "!clear [1-100]", value: "Delete messages in bulk" },
                    { name: "!userinfo @user", value: "User information" },
                )
                .setFooter({ text: "Discord News Staff Panel" })
                .setTimestamp();
            return message.channel.send({ embeds: [embed] });
        }
    }

    // UNBAN
    if (cmd === "unban") {
        if (!message.member.permissions.has(PermissionsBitField.Flags.BanMembers)) {
            return message.reply("❌ You do not have permission!");
        }
        const userId = args[0];
        if (!userId) return message.reply("❌ Provide a user ID!");
        
        await message.guild.members.unban(userId).catch(() => {
            return message.reply("❌ Failed to unban. Check the user ID and try again.");
        }
        );
        const embed = new EmbedBuilder()
            .setColor("Blue")
            .setTitle("✅ User unbanned")
            .addFields(
                { name: "👤 User ID", value: userId },
                { name: "🛡️ Moderator", value: message.author.tag }
            )
            .setTimestamp();
        await message.channel.send({ embeds: [embed] });
        await sendLog(embed);
    }

    // WARN
    if (cmd === "warn") {
        if (!message.member.permissions.has(PermissionsBitField.Flags.ModerateMembers)) {
            return message.reply("❌ You do not have permission!");
        }
        const target = message.mentions.members.first();
        if (!target) return message.reply("❌ Mention a user!");
        const reason = args.slice(1).join(" ") || "No reason provided";

        const embed = new EmbedBuilder()
            .setColor("Yellow")
            .setTitle("⚠️ User warned")
            .addFields(
                { name: "👤 User", value: `${target.user.tag} (${target.id})` },
                { name: "🛡️ Moderator", value: message.author.tag },
                { name: "📝 Reason", value: reason }
            )
            .setTimestamp();
        await message.channel.send({ embeds: [embed] });
        await sendLog(embed);
    }
 
    // Remove role
if (cmd === "removerole") {
    if (!message.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
        return message.reply("❌ You do not have permission!");
    }
    const target = message.mentions.members.first();
    if (!target) return message.reply("❌ Mention a user!");
    const role = message.mentions.roles.first();
    if (!role) return message.reply("❌ Mention a role!");

    if (!target.roles.cache.has(role.id)) {
        return message.reply("❌ That user does not have that role!");
    }

    await target.roles.remove(role).catch(() => {});
    const embed = new EmbedBuilder()
        .setColor("Red")
        .setTitle("❌ Role removed")
        .addFields(
            { name: "👤 User", value: `${target.user.tag} (${target.id})` },
            { name: "🛡️ Moderator", value: message.author.tag },
            { name: "📝 Role", value: role.name }
        )
        .setTimestamp();
    await message.channel.send({ embeds: [embed] });
    await sendLog(embed);
}
    // Add role
    if (cmd === "addrole") {
        if (!message.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
            return message.reply("❌ You do not have permission!");
        }
        const target = message.mentions.members.first();
        if (!target) return message.reply("❌ Mention a user!");
        const role = message.mentions.roles.first();
        if (!role) return message.reply("❌ Mention a role!");

        if (target.roles.cache.has(role.id)) {
            return message.reply("❌ That user already has that role!");
        }

        await target.roles.add(role).catch(() => {});
        const embed = new EmbedBuilder()
            .setColor("Green")
            .setTitle("✅ Role added")
            .addFields(
                { name: "👤 User", value: `${target.user.tag} (${target.id})` },
                { name: "🛡️ Moderator", value: message.author.tag },
                { name: "📝 Role", value: role.name }
            )
            .setTimestamp();
        await message.channel.send({ embeds: [embed] });
        await sendLog(embed);
    }

    // KICK
    if (cmd === "kick") {
        if (!message.member.permissions.has(PermissionsBitField.Flags.KickMembers)) {
            return message.reply("❌ You do not have permission!");
        }
        const target = message.mentions.members.first();
        if (!target) return message.reply("❌ Mention a user!");
        if (!target.kickable) return message.reply("❌ Cannot kick this user!");

        const reason = args.slice(1).join(" ") || "No reason provided";
        await target.kick(reason).catch(() => {});

        const embed = new EmbedBuilder()
            .setColor("Orange")
            .setTitle("👢 User kicked")
            .addFields(
                { name: "👤 User", value: `${target.user.tag} (${target.id})` },
                { name: "🛡️ Moderator", value: message.author.tag },
                { name: "📝 Reason", value: reason }
            )
            .setTimestamp();
        await message.channel.send({ embeds: [embed] });
        await sendLog(embed);
    }
    // UNREPORT MEMBER
    if (cmd === "unreportmember") {
        if (!message.member.permissions.has(PermissionsBitField.Flags.ModerateMembers)) {
            return message.reply("❌ You do not have permission!");
        }
        const target = message.mentions.members.first();
        if (!target) return message.reply("❌ Mention a user!");

        const embed = new EmbedBuilder()
            .setColor("Green")
            .setTitle("✅ Report removed")
            .addFields(
                { name: "👤 User", value: `${target.user.tag} (${target.id})` },
                { name: "🛡️ Moderator", value: message.author.tag }
            )
            .setTimestamp();
        await message.channel.send({ embeds: [embed] });
        await sendLog(embed);
    }

    // REPORT MEMBER
    if (cmd === "reportmember") {
        if (args.length < 2) {
            return message.reply("❌ Usage: !reportmember @user [reason]");
        }
        const target = message.mentions.members.first();
        if (!target) return message.reply("❌ Mention a user!");
        const reason = args.slice(1).join(" ") || "No reason provided";

        const embed = new EmbedBuilder()
            .setColor("Purple")
            .setTitle("🚨 User reported")
            .addFields(
                { name: "👤 User", value: `${target.user.tag} (${target.id})` },
                { name: "🛡️ Reporter", value: message.author.tag },
                { name: "📝 Reason", value: reason }
            )
            .setTimestamp();
        await message.channel.send({ embeds: [embed] });
        await sendLog(embed);
    }

    // BAN
    if (cmd === "ban") {
        if (!message.member.permissions.has(PermissionsBitField.Flags.BanMembers)) {
            return message.reply("❌ You do not have permission!");
        }
        const target = message.mentions.members.first();
        if (!target) return message.reply("❌ Mention a user!");
        if (!target.bannable) return message.reply("❌ Cannot ban this user!");

        const reason = args.slice(1).join(" ") || "No reason provided";
        await target.ban({ reason, deleteMessageSeconds: 86400 }).catch(() => {});

        const embed = new EmbedBuilder()
            .setColor("Red")
            .setTitle("🔨 User banned")
            .addFields(
                { name: "👤 User", value: `${target.user.tag} (${target.id})` },
                { name: "🛡️ Moderator", value: message.author.tag },
                { name: "📝 Reason", value: reason }
            )
            .setTimestamp();
        await message.channel.send({ embeds: [embed] });
        await sendLog(embed);
    }

    // CLEAR
    if (cmd === "clear") {
        if (!message.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
            return message.reply("❌ You do not have permission!");
        }
        const amount = parseInt(args[0]);
        if (!amount || amount < 1 || amount > 100) {
            return message.reply("❌ Enter a number between 1-100!");
        }
        const deleted = await message.channel.bulkDelete(amount, true).catch(() => null);
        const count = deleted?.size ?? 0;

        const msg = await message.channel.send(`🗑️ Deleted ${count} messages.`);
        setTimeout(() => msg.delete().catch(() => {}), 3000);

        const embed = new EmbedBuilder()
            .setColor("Grey")
            .setTitle("🗑️ Clear executed")
            .addFields(
                { name: "🛡️ Moderator", value: message.author.tag },
                { name: "📌 Channel", value: `${message.channel}` },
                { name: "🔢 Messages deleted", value: `${count}` }
            )
            .setTimestamp();
        await sendLog(embed);
    }

    // USERINFO
    if (cmd === "userinfo") {
        const target = message.mentions.members.first() || message.member;
        const embed = new EmbedBuilder()
            .setColor("Blurple")
            .setTitle(`👤 Info: ${target.user.tag}`)
            .setThumbnail(target.user.displayAvatarURL())
            .addFields(
                { name: "🆔 ID", value: target.id },
                { name: "📅 Account created", value: target.user.createdAt.toDateString() },
                { name: "📥 Joined server", value: target.joinedAt?.toDateString() ?? "N/A" },
                { name: "🎭 Roles", value: target.roles.cache.map(r => r.name).join(", ").slice(0, 300) || "No roles" }
            )
            .setTimestamp();
        return message.channel.send({ embeds: [embed] });
    }

}); // <-- Close messageCreate

// ===== ANTI-RAID =====
const WHITELIST_IDS = [
    "", // If you have a bot for testing, put its ID here to prevent it from being kicked by the anti-raid system
];

client.on("guildMemberAdd", async (member) => {
    // Ignore whitelisted bots
    if (WHITELIST_IDS.includes(member.id)) return;

    const accountAgeMs = Date.now() - member.user.createdTimestamp;
    const minAge = 1000 * 60 * 60 * 24 * 7;

    if (accountAgeMs < minAge) {
        await member.kick("Anti-raid: account too new (under 7 days)").catch(() => {});

        const embed = new EmbedBuilder()
            .setColor("DarkRed")
            .setTitle("🚨 Anti-Raid: New account kicked")
            .addFields(
                { name: "👤 User", value: `${member.user.tag} (${member.id})` },
                { name: "📅 Account created", value: `${member.user.createdAt.toDateString()}` }
            )
            .setTimestamp();
        await sendLog(embed);
    }
});

// ===== LOG: message deleted =====
client.on("messageDelete", async (message) => {
    if (!message.guild || message.author?.bot) return;

    const embed = new EmbedBuilder()
        .setColor("Grey")
        .setTitle("🗑️ Message deleted")
        .addFields(
            { name: "👤 User", value: message.author?.tag ?? "Unknown" },
            { name: "📌 Channel", value: `${message.channel}` },
            { name: "💬 Content", value: message.content?.slice(0, 500) || "*(no text content)*" }
        )
        .setTimestamp();
    await sendLog(embed);
});

// ===== LOGIN =====
client.login(TOKEN);