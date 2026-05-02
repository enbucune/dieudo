import os
import discord
from discord.ext import commands
from supabase import create_client, Client

# Lấy thông tin từ Render Environment Variables
TOKEN = os.getenv("DISCORD_TOKEN")
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("DB_POSTGRESDB_PASSWORD") 

# Kết nối Supabase (Trí nhớ vĩnh viễn)
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# Cấu hình Bot Discord
intents = discord.Intents.default()
intents.message_content = True
bot = commands.Bot(command_prefix="!", intents=intents)

@bot.event
async def on_ready():
    print(f'Bot {bot.user} đã sẵn sàng!')

@bot.command()
async def hello(ctx):
    await ctx.send("Chào chủ nhân! Tôi đã sẵn sàng hỗ trợ việc ở trạm xe buýt và đàn mèo.")

# Chạy Bot
if TOKEN:
    bot.run(TOKEN)
