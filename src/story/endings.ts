import type { L } from './job';

/** Kapanış: seçilen final, ardından üye olunan topluluğun şehirde bıraktığı iz. */
export const endings: Record<'sehir' | 'deniz', { title: L; body: L; factions: Record<'acikkapi' | 'golgepazar' | 'sessizhat' | 'yok', L> }> = {
  sehir: {
    title: ['Şehir hatırladı', 'The city remembered'],
    body: [
      'Sabah 03:12’de Defter’in bütün uydurma satırları, yanlarında iki harfle açıldı: UY. İnsanlar önce kendi adına baktı, sonra komşusununkine.\n\nMizan’ın kulesi karardı. Nermin Hanım borç defterini yeniden kâğıda yazmaya başladı. En alta bir satır ekledi: D., bir kalem.\n\nAynı sabah öteki yedi şehirde de o iki harf belirdi. Akkıyı’da kimse şaşırmadı, Leyla’nın babası çoktan kapı kapı anlatmıştı. Mahkeme, Kesinti’nin bir emirle başladığını yazılı olarak kabul etti. Kurul başkanı ifade vermedi. Genelde konuşmazmış.\n\nElif arşivin kapısını açık bıraktı. Seda haberi kendi adıyla okudu, diploması arkasındaki duvardaydı.\n\nDeniz’in kaydı geri gelmedi. Ama her akşam masada iki kupa duruyor ve ikisi de boşalıyor.',
      'At 03:12 every made-up line in the Ledger opened up with two letters next to it: UY. People looked for their own names first, then their neighbours’.\n\nMizan’s tower went dark. Nermin started writing her credit book on paper again. She added a row at the bottom: D., one pen.\n\nThat same morning the two letters appeared in the other seven cities. Nobody in Akkıyı was surprised. Leyla’s father had already gone from door to door telling them. The court accepted in writing that the Outage had begun with an order. The chair of the board made no statement. Not a talker, apparently.\n\nElif left the archive door open. Seda read the news under her own name, with her diploma on the wall behind her.\n\nDeniz’s record never came back. But every evening there are two mugs on the table, and both of them get emptied.',
    ],
    factions: {
      acikkapi: ['Açık Kapı’nın gönüllüleri kayıtları kapı kapı dolaşarak onardı. İki yıl sürdü. Kimse acele etmedi.', 'Open Door’s volunteers went from door to door repairing the records. It took two years. Nobody hurried.'],
      golgepazar: ['Gölge Pazar o gün hiçbir şey satmadı. Terazi, tezgâha bir not bıraktı: “Bugünlük bedava.”', 'Shadow Market sold nothing that day. Scales left a note on the counter: “Free, just for today.”'],
      sessizhat: ['Sessiz Hat gerçeği bütün frekanslardan yayınladı ve sonra, adına yakışır biçimde, sustu.', 'Silent Line broadcast the truth on every frequency and then, true to its name, went quiet.'],
      yok: ['Bunu kimin yaptığını kimse öğrenemedi. Duvarlarda yalnızca bir kod adı kaldı: seninki.', 'Nobody ever found out who did it. All that is left is a code name on the walls. Yours.'],
    },
  },
  deniz: {
    title: ['Deniz geri döndü', 'Deniz came back'],
    body: [
      'Sabah 03:12’de Defter’e tek bir satır yazıldı. Bir ad, bir doğum yeri, bir kardeş. Şehir hiçbir şey fark etmeden uyandı.\n\nKapı sabah yedide çaldı. Dokuz yıl sonra ilk kez iki kişilik kahvaltı hazırladın. Deniz ekmeği yakarak yardım etti.\n\nElif, Deniz’i arşivin kapısında görünce yalnızca “geç kaldın” dedi ve çay koydu. Seda o akşam hiçbir açıklama yapmadan İki Kupa’yı çaldı.\n\nÖteki yedi şehirde Defter hâlâ aynı yalanı söylüyor, ama aynalar artık kimseyi düzeltmiyor. İnsanlar birer satır yazıyor: bir borç, bir nikâh, bir ad. Leyla’nın babası yeniden mektup taşıyor, çünkü herkes birbirine yazmaya başladı.\n\nDefter hâlâ yanılıyor. Ama artık bunu bilen iki kişisiniz ve ikinizin de elinde aynı araç var.',
      'At 03:12 a single line was written into the Ledger. A name, a birthplace, one sibling. The city woke up without noticing.\n\nThere was a knock at seven. For the first time in nine years you made breakfast for two. Deniz helped by burning the toast.\n\nWhen Elif saw Deniz at the archive door, she only said “you’re late” and made tea. That evening Seda played Two Mugs and gave no reason.\n\nIn the other seven cities the Ledger still tells the same lie, but the mirrors no longer correct anyone. People are writing one line each: a debt, a marriage, a name. Leyla’s father is delivering letters again, because everyone has started writing to each other.\n\nThe Ledger is still wrong. But now two of you know it, and you are both holding the same tool.',
    ],
    factions: {
      acikkapi: ['Açık Kapı kararını anladı. “Bir kişiyle başlanır,” dediler ve sıradaki kaydı açtılar.', 'Open Door understood. “You start with one,” they said, and opened the next record.'],
      golgepazar: ['Gölge Pazar kopyanın boş kabını senden satın almak istedi. İlk kez hayır dedin ve pazarlık etmedin.', 'Shadow Market offered to buy the empty copy. For the first time you said no, and you didn’t haggle.'],
      sessizhat: ['Sessiz Hat uzun süre yazmadı. Sonra tek kelime geldi: “Olsun.” Şehir için başka bir yol arıyorlar.', 'Silent Line did not write for a long time. Then two words came: “All right.” They are looking for another way for the city.'],
      yok: ['Kimseye anlatmadın. Zaten sormadılar: Defter’e göre Deniz hep buradaydı.', 'You told nobody. Nobody asked either: according to the Ledger, Deniz was always here.'],
    },
  },
};
