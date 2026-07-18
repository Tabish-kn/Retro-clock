const hour=document.getElementById("clock-hour");
const minute=document.getElementById("clock-minutes");
const second=document.getElementById("clock-seconds");

const dayWeek=document.getElementById("date-day-week");
const month=document.getElementById("date-month");
const day=document.getElementById("date-day");
const year=document.getElementById("date-year");

const txtHour=document.getElementById("text-hour");
const txtMinute=document.getElementById("text-minutes");
const txtSecond=document.getElementById("text-seconds");
const txtAmPm=document.getElementById("text-ampm");

const days=[
"Sunday",
"Monday",
"Tuesday",
"Wednesday",
"Thursday",
"Friday",
"Saturday"
];

const months=[
"Jan",
"Feb",
"Mar",
"Apr",
"May",
"Jun",
"Jul",
"Aug",
"Sep",
"Oct",
"Nov",
"Dec"
];

function updateClock(){

const date=new Date();

let h=date.getHours();
let m=date.getMinutes();
let s=date.getSeconds();

const analogHour=(h%12)*30+m*0.5;
const analogMinute=m*6+s*0.1;
const analogSecond=s*6;

hour.style.transform=`rotate(${analogHour}deg)`;
minute.style.transform=`rotate(${analogMinute}deg)`;
second.style.transform=`rotate(${analogSecond}deg)`;

dayWeek.innerHTML=days[date.getDay()];
month.innerHTML=months[date.getMonth()];
day.innerHTML=date.getDate()+",";
year.innerHTML=date.getFullYear();

let ampm="AM";

if(h>=12){
ampm="PM";
}

let displayHour=h%12;

if(displayHour===0){
displayHour=12;
}

txtHour.innerHTML=String(displayHour).padStart(2,"0");
txtMinute.innerHTML=String(m).padStart(2,"0");
txtSecond.innerHTML=String(s).padStart(2,"0");
txtAmPm.innerHTML=ampm;

}

updateClock();

setInterval(updateClock,1000);