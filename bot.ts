import { Bot, Context, InlineKeyboard } from "grammy";
import dotenv from "dotenv";
import { IPlayer } from "./types";
import axiosServerInstance from "./axiosConfig";

dotenv.config();

const bot = new Bot<Context>(process.env.TELEGRAM_BOT_TOKEN!);
const fwt = bot.chatType("private");

/**
 * Update referrer's balance for new referral.
 * @param referrerId - ID of the referrer.
 * @param bonus - Bonus to add.
 */
const updateBalance = async (referrerId: string, bonus: number) => {
  try {
    const {
      data: { score: currentPlayerBalance },
    } = await axiosServerInstance.get(`/api/players/${referrerId}`);
    const newBalance = currentPlayerBalance + bonus;
    await axiosServerInstance.patch(
      `/api/players/${referrerId}/updatebalance`,
      { amount: newBalance }
    );
  } catch (error) {
    console.error("Error updating balance:", error);
  }
};

/**
 * Create a new player.
 * @param user - Telegram user object.
 * @param referrerId - ID of the referrer.
 */
const createNewPlayer = async (user: any, referrerId: string | null) => {
  const newPlayer: IPlayer = {
    _id: user.id.toString(),
    first_name: user.first_name,
    last_name: user.last_name || undefined,
    username: user.username || undefined,
    score: 5000,
    ref_id: referrerId || user.id.toString(),
    referrals: [],
    is_premium: user.is_premium || false,
    boostLevels: {
      Multitap: 1,
      EnergyLimit: 1,
      RechargingSpeed: 1,
    },
    not: 0,
  };

  await axiosServerInstance.post("/api/players", newPlayer);
};

/**
 * Initialize player and handle referral bonuses.
 * @param user - Telegram user object.
 * @param referrerId - ID of the referrer.
 */
const initializePlayer = async (user: any, referrerId: string | null) => {
  try {
    // Check if player already exists
    await axiosServerInstance.get(`/api/players/${user.id}`);
    return;
  } catch (error: any) {
    if (error.response && error.response.status === 404) {
      // Player does not exist, create a new player
      try {
        await createNewPlayer(user, referrerId);

        // Handle referral bonus if there's a referrer
        if (referrerId) {
          const bonus = user.is_premium ? 25000 : 5000;
          await updateBalance(referrerId, bonus);
          await updateBalance(user.id.toString(), bonus);
          await axiosServerInstance.patch(
            `/api/players/${referrerId}/addreferral`,
            { ref_id: user.id.toString() }
          );
        }
      } catch (createError) {
        console.error("Error creating player:", createError);
      }
    } else {
      console.error("Error fetching player:", error);
    }
  }
};

const mainMessage = `
⭐️ Welcome to FunWithTon - The Revolutionary Tapping App on Telegram!

🚀 Discover FunWithTon 💙, a groundbreaking project reshaping Telegram tapping applications.

🔥 Complete missions, invite friends, and enhance your coins capacity to maximize your earnings.

🔥 Join FunWithTon and begin your tapping adventure today 💎

Tap <b>Start App</b>, click here 👇
`;

const startMessage = `
❌ You have not subscribed to the channel yet, subscribe to https://t.me/FunWithTon and then click <b>Verify</b> to continue.
`;

const openWebAppInlineKeyboard = new InlineKeyboard()
  .webApp("Start App", "https://funwithton.site")
  .row()
  .url("Join Community", "https://t.me/FunWithTon")
  .row()
  .url("Follow Twitter", "https://twitter.com/funwithton")
  .row()
  .url("Help", "https://telegra.ph/FunWithTon-07-06");

const verifyJoinChannelInlineKeyboard = new InlineKeyboard()
  .text("Verify", "verify")
  .row();

/**
 * Check if user is a channel member.
 * @param userId - Telegram user ID.
 */
const isUserChannelMember = async (userId: number) => {
  const { status } = await bot.api.getChatMember("@FunWithTon", userId);
  return ["member", "administrator", "creator"].includes(status);
};

const sendStartAppMessage = async (ctx: Context) => {
  await ctx.replyWithPhoto("https://imgur.com/Nvgdkhl", {
    caption: mainMessage,
    reply_markup: openWebAppInlineKeyboard,
    parse_mode: "HTML",
  });
};

const sendVerifyMessage = async (ctx: Context) => {
  await ctx.reply(startMessage, {
    reply_markup: verifyJoinChannelInlineKeyboard,
    parse_mode: "HTML",
  });
};

fwt.command("start", async (ctx) => {
  const user = ctx.from;
  if (!user) return ctx.reply("Failed to get user data.");

  try {
    await ctx.api.sendChatAction(ctx.chat.id, "typing");
  } catch (error) {
    console.error("Error send chat action :", error);
  }

  try {
    const ref_id = ctx.match?.split("ref_")[1] || null;
    await initializePlayer(user, ref_id);
  } catch (error) {
    console.error("Error initializing player:", error);
  }

  try {
    const isMember = await isUserChannelMember(user.id);
    isMember ? await sendStartAppMessage(ctx) : await sendVerifyMessage(ctx);
  } catch (error) {
    console.error("Error Checking channel membership:", error);
  }
});

fwt.callbackQuery("verify", async (ctx) => {
  try {
    await ctx.api.sendChatAction(ctx.chat.id, "typing");
  } catch (error) {
    console.error("Error send chat action :", error);
  }

  try {
    const isMember = await isUserChannelMember(ctx.from.id);
    isMember ? await sendStartAppMessage(ctx) : await sendVerifyMessage(ctx);
  } catch (error) {
    console.error("Error checking channel membership:", error);
  }
});

bot.catch((err) => {
  console.error("Error in bot:", err);
});

bot.start();
