const TravelSearch = (() => {
  const trips = [
    {name:"ვენეცია",country:"იტალია",aliases:"venice italy venezia",image:"venice",price:790,days:4,tag:"პოპულარული",desc:"არხები, ისტორიული ქუჩები და სან მარკოს მოედანი.",daysOfMonth:[8,22],capacity:8},
    {name:"პარიზი",country:"საფრანგეთი",aliases:"paris france",image:"paris",price:990,days:5,tag:"ქალაქის ტური",desc:"ეიფელის კოშკი, მუზეუმები და სეირნობა სენის სანაპიროზე.",daysOfMonth:[10,24],capacity:6},
    {name:"ტოკიო",country:"იაპონია",aliases:"tokyo japan",image:"tokyo",price:1890,days:7,tag:"აღმოაჩინე",desc:"თანამედროვე ქალაქი, ტაძრები და იაპონური კულტურა.",daysOfMonth:[12,26],capacity:5},
    {name:"ჩინკვე-ტერე",country:"იტალია",aliases:"cinque terre italy",image:"italy",price:890,days:5,tag:"სანაპირო",desc:"ფერადი სანაპირო სოფლები და ხმელთაშუა ზღვის ხედები.",daysOfMonth:[15,28],capacity:7},
    {name:"ზღვის დასვენება",country:"სანაპირო",aliases:"beach sea coast",image:"hero",price:690,days:6,tag:"დასვენება",desc:"ქვიშიანი სანაპირო და დასვენება ზღვის პირას.",daysOfMonth:[9,20],capacity:8},
    {name:"იტალიის ქალაქები",country:"იტალია",aliases:"italy venice rome florence",image:"venice",price:1590,oldPrice:1990,discount:20,days:7,tag:"ფასდაკლება −20%",desc:"რომი, ვენეცია და ფლორენცია — იტალიური ქალაქების ერთ ტურში.",daysOfMonth:[6,20],capacity:8},
    {name:"პარიზი + ვერსალი",country:"საფრანგეთი",aliases:"paris versailles france",image:"paris",price:1190,oldPrice:1490,discount:20,days:6,tag:"ფასდაკლება −20%",desc:"პარიზის ღირსშესანიშნაობები და ვერსალის სასახლე ერთ მარშრუტში.",daysOfMonth:[9,23],capacity:6},
    {name:"ტოკიო + კიოტო",country:"იაპონია",aliases:"tokyo kyoto japan",image:"tokyo",price:1690,oldPrice:2090,discount:19,days:9,tag:"ფასდაკლება −19%",desc:"ტოკიოს ენერგიული ქუჩები და კიოტოს ტრადიციული ატმოსფერო.",daysOfMonth:[12,26],capacity:5},
    {name:"კაპადოკიის საჰაერო ტური",country:"თურქეთი",aliases:"cappadocia turkey turkiye",image:"travel",price:790,oldPrice:990,discount:20,days:5,tag:"ფასდაკლება −20%",desc:"კაპადოკიის ხეობები და საჰაერო ბურთებით ცნობილი ხედები.",daysOfMonth:[11,25],capacity:7}
  ];
  const key = d => d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0");
  const dateLabel = d => new Intl.DateTimeFormat(typeof document === "undefined" ? "ka-GE" : document.documentElement.lang,{day:"numeric",month:"long",year:"numeric"}).format(d);
  const monthLabel = d => new Intl.DateTimeFormat(typeof document === "undefined" ? "ka-GE" : document.documentElement.lang,{month:"long",year:"numeric"}).format(d);
  const normalize = s => String(s || "").trim().toLocaleLowerCase().replace(/\s+/g," ");
  function schedule(today = new Date(), source = trips){
    const start = new Date(today.getFullYear(),today.getMonth(),today.getDate());
    return source.map((trip,i)=>{
      const departures = [];
      for(let m=0;m<6;m++){
        const base = new Date(today.getFullYear(),today.getMonth()+m,1);
        trip.daysOfMonth.forEach((day,j)=>{
          const date = new Date(base.getFullYear(),base.getMonth(),day,12);
          if(date < start) return;
          const seats = Math.max(0,trip.capacity - ((i*2 + m*3 + j*2) % (trip.capacity+1)));
          departures.push({date,month:key(date),seats});
        });
      }
      return {...trip,departures};
    });
  }
  function matchesDestination(trip,query){
    const q = normalize(query);
    return !q || normalize([trip.name,trip.country,trip.aliases].join(" ")).includes(q);
  }
  function search(list,filters){
    return list.filter(t=>matchesDestination(t,filters.destination) &&
      t.departures.some(d=>(!filters.month || d.month===filters.month) && d.seats>=filters.guests));
  }
  function available(trip,filters){
    return trip.departures.filter(d=>(!filters.month || d.month===filters.month) && d.seats>=filters.guests);
  }
  return {trips,key,dateLabel,monthLabel,normalize,schedule,matchesDestination,search,available};
})();
if(typeof module !== "undefined" && module.exports) module.exports = TravelSearch;
