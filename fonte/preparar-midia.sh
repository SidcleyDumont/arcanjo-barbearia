#!/usr/bin/env bash
# Gera a mídia do site a partir de fonte/videos. Uso: FFMPEG=/caminho/ffmpeg bash fonte/preparar-midia.sh
# Para usar filmagens reais da casa: troque os arquivos/tempos abaixo e rode de novo.
set -euo pipefail
cd "$(dirname "$0")/.."
FF="${FFMPEG:-ffmpeg}"; V=fonte/videos; T=fonte/tmp; O=public/midia
mkdir -p $T $O/filme/g $O/filme/p $O/fotos
COR="eq=saturation=0.86:contrast=1.06:brightness=-0.015,colorbalance=rs=.03:bs=-.06:rm=.02:bm=-.05"
C16="crop=iw*0.84:ih*0.84"
# trecho: nome arquivo inicio duracao recorte
t(){ "$FF" -y -loglevel error -ss $3 -t $4 -i $V/mixkit-$2.mp4 -an -vf "$5,scale=1280:720:flags=lanczos,$COR,fps=24,format=yuv420p" -c:v libx264 -preset veryfast -crf 14 $T/$1.mp4; }
t a 43236 0.2 4.6 "$C16:iw*0.10:ih*0.16" &
t b 40128 0.1 3.0 "$C16:0:ih*0.1" &
t c 43222 8.0 4.0 "$C16:iw*0.16:0" &
t d 40122 0.1 2.8 "$C16:0:ih*0.08" &
wait
# hero saida crf largura x1 x2 x3 x4 (x = recorte horizontal de cada cena)
hero(){ local r="scale=1280:720" k=(); for x in $4 $5 $6 $7 $4; do if [ $3 = p ]; then k+=("crop=406:720:$x:0,scale=540:960"); else k+=("$r"); fi; done
"$FF" -y -loglevel error -i $T/a.mp4 -i $T/b.mp4 -i $T/c.mp4 -i $T/d.mp4 -t 0.7 -i $T/a.mp4 -filter_complex \
"[0]${k[0]}[a];[1]${k[1]}[b];[2]${k[2]}[c];[3]${k[3]}[d];[4]${k[4]}[e];[a][b]xfade=duration=0.7:offset=3.9[x];[x][c]xfade=duration=0.7:offset=6.2[y];[y][d]xfade=duration=0.7:offset=9.5[z];[z][e]xfade=duration=0.7:offset=11.6,trim=start=0.7,setpts=PTS-STARTPTS[v]" \
 -map "[v]" -an -c:v libx264 -preset slow -crf $2 -pix_fmt yuv420p -movflags +faststart $O/$1.mp4; "$FF" -y -loglevel error -i $O/$1.mp4 -frames:v 1 -c:v libwebp -quality 72 $O/$1.webp; }
hero abertura-g 26 g 0 0 0 0 & hero abertura-p 26 p 210 640 200 760 & wait
# filme da rolagem: 4 cenas x 36 quadros
f(){ "$FF" -y -loglevel error -ss $3 -t $4 -i $V/mixkit-$2.mp4 -an -vf "fps=36/$4,$5,scale=1280:720:flags=lanczos,$COR" -frames:v 36 -c:v libwebp -quality 58 $O/filme/g/$1-%02d.webp
 "$FF" -y -loglevel error -i $O/filme/g/$1-%02d.webp -vf "crop=406:720:'$6':0,scale=540:-2" -c:v libwebp -quality 56 $O/filme/p/$1-%02d.webp; }
f 1 271 1 12 "crop=iw:ih" 330 & f 2 43232 0.2 3.6 "crop=iw:ih" 380 & f 3 40122 0.1 3.4 "$C16:0:ih*0.08" 500 & f 4 43227 4.0 3.5 "crop=iw:ih" "540+6.5*n" & wait
# fotos
p(){ "$FF" -y -loglevel error -ss $3 -i $V/mixkit-$2.mp4 -frames:v 1 -vf "$4,$COR,scale=1400:-2:flags=lanczos" -c:v libwebp -quality 74 $O/fotos/$1.webp; "$FF" -y -loglevel error -i $O/fotos/$1.webp -vf scale=720:-2 -c:v libwebp -quality 70 $O/fotos/$1-p.webp; }
p cadeira 43236 1.6 "$C16:iw*0.10:ih*0.16" & p tesoura 43232 0.3 "crop=iw:ih" & p maquina 40122 0.7 "$C16:0:ih*0.08" & p nuca 40128 0.2 "crop=iw:ih" & wait
p perfil 43222 10.6 "crop=iw*0.84:ih*0.84:iw*0.16:0" & p barba 43225 2.6 "crop=iw:ih" & p secador 43235 5.8 "crop=iw:ih" & p ferramentas 271 7 "crop=iw:ih" & p final 43238 9.2 "crop=iw:ih" & wait
rm -r $T
n=$(find $O -type f -size 0 | wc -l); [ "$n" = 0 ] && [ -s $O/abertura-g.mp4 ] && [ -s $O/abertura-p.mp4 ] || { echo "ERRO: midia faltando ou vazia"; exit 1; }
du -sh $O/*
