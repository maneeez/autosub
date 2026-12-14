/* AutoSub mr.h host bridge. ExtendScript ES3. Native SRT import follows the working v0.1 baseline. */
$._autoSubMRH11 = $._autoSubMRH11 || {jobs:{}};
(function (H) {
    function error(code,message) { var e=new Error(message);e.code=code;throw e; }
    function active() { var s=app.project.activeSequence;if(!s)error('NO_SEQUENCE','Tidak ada active sequence. Buka timeline terlebih dahulu.');return s; }
    function id(s) { return String(s.sequenceID); }
    function endSeconds(s) { return Number(s.end)/254016000000; }
    function match(a,b) { return Math.abs(a-b)<0.0001; }
    function clipInfo(c,t,i) {
        var media='';try{media=c.projectItem.getMediaPath();}catch(ignore){}
        var speed=1;try{speed=c.getSpeed();}catch(ignore2){}
        return {track:t,index:i,node:String(c.nodeId),name:String(c.name),mediaPath:String(media),start:Number(c.start.seconds),end:Number(c.end.seconds),sourceIn:Number(c.inPoint.seconds),sourceOut:Number(c.outPoint.seconds),speed:Number(speed),disabled:!!c.disabled};
    }
    function signature(s) {
        var result=[id(s),String(s.end),String(s.zeroPoint)],t,i;
        for(t=0;t<s.audioTracks.numTracks;t++){
            var tr=s.audioTracks[t];result.push('A'+t+':'+tr.clips.numItems);
            for(i=0;i<tr.clips.numItems;i++)result.push(clipInfo(tr.clips[i],t,i));
        }
        return JSON.stringify(result);
    }
    function selected(s) {
        var sel=s.getSelection(),audio=[],video=[],t,i,j,c;
        if(!sel||!sel.length)error('NO_SELECTION','Tidak ada clip terpilih. Pilih satu clip audio atau pasangan video/audio di timeline.');
        for(j=0;j<sel.length;j++){
            for(t=0;t<s.audioTracks.numTracks;t++)for(i=0;i<s.audioTracks[t].clips.numItems;i++){
                c=s.audioTracks[t].clips[i];if(String(c.nodeId)===String(sel[j].nodeId))audio.push(clipInfo(c,t,i));
            }
            if(String(sel[j].mediaType)==='Video')video.push(sel[j]);
        }
        if(audio.length===1)return audio[0];
        if(audio.length>1)error('SELECTION','Beberapa clip audio dipilih. Pilih satu clip audio saja.');
        if(video.length!==1)error('NO_AUDIO','Pilihan tidak memiliki satu clip audio yang jelas. Pilih clip pada A1/A2.');
        var v=video[0],vp='';try{vp=v.projectItem.getMediaPath();}catch(ignore){}
        // Match only an unambiguous timeline audio counterpart, not arbitrary source-file audio.
        for(t=0;t<s.audioTracks.numTracks;t++)for(i=0;i<s.audioTracks[t].clips.numItems;i++){
            c=s.audioTracks[t].clips[i];var ci=clipInfo(c,t,i);
            if(vp && ci.mediaPath===vp && match(ci.start,v.start.seconds) && match(ci.end,v.end.seconds) && match(ci.sourceIn,v.inPoint.seconds))audio.push(ci);
        }
        if(audio.length!==1)error('NO_AUDIO','Audio pasangan video tidak ditemukan atau ambigu. Klik langsung clip audio pada A1/A2.');
        return audio[0];
    }
    function inspect(p) {
        var s=active(),sel=null,track,start=0,end=endSeconds(s);
        if(p.source==='selected'||p.range==='selected')sel=selected(s);
        if(p.source==='selected')track=sel.track;else track=Number(p.source);
        if(!isFinite(track)||Math.floor(track)!==track||track<0||track>=s.audioTracks.numTracks)error('NO_AUDIO','Audio track tidak tersedia. Klik Refresh Timeline.');
        if(p.range==='selected'){start=sel.start;end=sel.end;}
        else if(p.range==='inout'){
            start=Number(s.getInPointAsTime().seconds);end=Number(s.getOutPointAsTime().seconds);
            if(start<0||end<=start||end>endSeconds(s)+.1)error('RANGE','Tentukan In dan Out yang valid di sequence terlebih dahulu.');
        }else if(p.range!=='entire')error('RANGE','Range tidak valid.');
        if(p.source==='selected'){start=Math.max(start,sel.start);end=Math.min(end,sel.end);}
        if(!isFinite(start)||!isFinite(end)||end<=start)error('RANGE','Rentang tidak beririsan dengan audio yang dipilih.');
        var hasAudio=false,tr=s.audioTracks[track];
        for(var i=0;i<tr.clips.numItems;i++){
            var c=tr.clips[i];if(p.source==='selected'&&i!==sel.index)continue;
            if(c.end.seconds>start && c.start.seconds<end && !c.disabled){hasAudio=true;break;}
        }
        if(!hasAudio)error('NO_AUDIO','Tidak ada clip audio aktif pada track dan rentang ini.');
        var frame=Number(s.timebase)/254016000000;if(!isFinite(frame)||frame<=0)frame=1/30;
        return {sequenceId:id(s),projectId:String(app.project.documentID),sequenceName:String(s.name),signature:signature(s),track:track,selectedIndex:p.source==='selected'?sel.index:-1,start:start,end:end,frame:frame,source:p.source,range:p.range};
    }
    function requireOriginal(info) {
        var s=active();
        if(String(app.project.documentID)!==info.projectId||id(s)!==info.sequenceId)error('SEQUENCE_CHANGED','Sequence/project aktif berubah. Kembali ke sequence asal, lalu generate ulang.');
        if(signature(s)!==info.signature)error('TIMELINE_CHANGED','Audio timeline berubah selama proses. Generate ulang agar timestamp tetap sinkron.');
        return s;
    }
    function jobFor(p) { var j=H.jobs[p.job];if(!j)error('JOB','Sesi audio tidak tersedia. Generate ulang.');return j; }
    function findSequence(project,seqId){for(var i=0;i<project.sequences.numSequences;i++)if(id(project.sequences[i])===seqId)return project.sequences[i];return null;}
    function cleanupJob(j) {
        var ok=true;
        try{
            if(j.clone && findSequence(j.project,id(j.clone))){
                if(j.project.activeSequence && id(j.project.activeSequence)===id(j.clone))j.project.activeSequence=j.original;
                j.project.deleteSequence(j.clone);
                if(findSequence(j.project,id(j.clone)))ok=false;
            }
        }catch(ignore){ok=false;}
        if(ok)delete H.jobs[j.token];return ok;
    }
    function findItem(parent,wanted) {
        if(!parent||!parent.children)return null;
        wanted=wanted.replace(/\\/g,'/').toLowerCase();
        for(var i=0;i<parent.children.numItems;i++){
            var child=parent.children[i];
            try{if(child.getMediaPath&&String(child.getMediaPath()).replace(/\\/g,'/').toLowerCase()===wanted)return child;}catch(ignore){}
            var found=findItem(child,wanted);if(found)return found;
        }return null;
    }
    var methods={
        refresh:function(){var s=active(),tracks=[];for(var i=0;i<s.audioTracks.numTracks;i++)tracks.push({index:i,name:String(s.audioTracks[i].name),clips:s.audioTracks[i].clips.numItems});return {sequenceName:String(s.name),tracks:tracks,appPath:String(app.path),version:String(app.version)};},
        inspect:inspect,
        choosePreset:function(){var f=File.openDialog('Pilih preset Waveform Audio (.epr)','Adobe export preset:*.epr',false);return {path:f?f.fsName:''};},
        validatePresets:function(p){var s=active();for(var i=0;i<p.paths.length;i++){
            var f=new File(p.paths[i]);if(!f.exists)continue;
            try{var ext=String(s.getExportFileExtension(f.fsName)).toLowerCase().replace(/^\./,'');if(ext==='wav')return {path:f.fsName};}catch(ignore){}
        }error('PRESET','Preset WAV Premiere tidak ditemukan. Buka Audio Setup > Pilih preset WAV. Petunjuk ada di README_INSTALL.txt.');},
        begin:function(p){
            var s=requireOriginal(p.info),existing={},i,clone=null;
            if(!/^[a-f0-9]{24}$/.test(p.job))error('JOB','ID proses tidak valid.');
            if(!s.createCaptionTrack)error('CAPTIONS','Build Premiere ini tidak menyediakan createCaptionTrack().');
            for(var old in H.jobs)if(H.jobs.hasOwnProperty(old))error('BUSY','Proses sebelumnya belum dibersihkan. Klik Bersihkan sesi di Audio Setup.');
            for(i=0;i<app.project.sequences.numSequences;i++)existing[id(app.project.sequences[i])]=true;
            var project=app.project;
            var j={token:p.job,project:project,original:s,info:p.info,clone:null};H.jobs[p.job]=j;
            try{
                s.clone();
                for(i=0;i<project.sequences.numSequences;i++){var candidate=project.sequences[i];if(!existing[id(candidate)]){clone=candidate;break;}}
                if(!clone||id(clone)===id(s))error('CLONE','Premiere gagal membuat salinan sequence sementara.');
                j.clone=clone;clone.name='AutoSub_TMP_'+p.job;clone.setZeroPoint('0');
                for(var t=0;t<clone.audioTracks.numTracks;t++){
                    var tr=clone.audioTracks[t];tr.setMute(t===p.info.track?0:1);
                    if(t===p.info.track && p.info.selectedIndex>=0){
                        // Remove only unrelated items on the cloned track; never ripple or alter source sequence.
                        for(i=tr.clips.numItems-1;i>=0;i--)if(i!==p.info.selectedIndex)tr.clips[i].remove(false,false);
                    }
                }
                project.activeSequence=s;
                return {job:p.job};
            }catch(e){cleanupJob(j);throw e;}finally{try{project.activeSequence=s;}catch(ignore){}}
        },
        render:function(p){
            var j=jobFor(p);requireOriginal(j.info);
            if(p.start<j.info.start-.1||p.end>j.info.end+.1||p.end<=p.start||p.end-p.start>260)error('RANGE','Rentang render tidak valid.');
            var f=new File(p.file),preset=new File(p.preset);
            if(!f.parent.exists||!preset.exists)error('TEMP','File sementara/preset tidak dapat diakses.');
            var s=j.clone;s.setInPoint(p.start);s.setOutPoint(p.end);
            var actualStart=Number(s.getInPointAsTime().seconds),actualEnd=Number(s.getOutPointAsTime().seconds);
            if(Math.abs(actualStart-p.start)>j.info.frame+.001||Math.abs(actualEnd-p.end)>j.info.frame+.001)error('RANGE','Premiere tidak menerapkan rentang render dengan benar.');
            // Documented, synchronous in Premiere. Network requests are never run on this host thread.
            s.exportAsMediaDirect(f.fsName,preset.fsName,app.encoder.ENCODE_IN_TO_OUT);
            if(!f.exists||f.length<=44)error('RENDER','Premiere gagal membuat audio sementara. Periksa preset WAV, audio offline, dan ruang disk.');
            return {start:actualStart,end:actualEnd};
        },
        finish:function(p){
            var j=jobFor(p),s=requireOriginal(j.info),f=new File(p.file);
            if(!f.exists)error('TEMP','File caption sementara tidak ditemukan.');
            if(!app.project.importFiles([f.fsName],true,app.project.rootItem,false))error('CAPTIONS','Premiere gagal mengimpor subtitle sementara.');
            var pi=findItem(app.project.rootItem,f.fsName);
            if(!pi)error('CAPTIONS','ProjectItem caption tidak ditemukan setelah import.');
            // Retained from the verified prototype: absolute sequence-relative SRT + zero insertion offset.
            var made=s.createCaptionTrack(pi,0,Sequence.CAPTION_FORMAT_SUBTITLE);
            if(!made)error('CAPTIONS','Premiere gagal membuat caption track. SRT telah diimpor ke Project panel; tidak dicoba ulang otomatis.');
            return {created:true};
        },
        cleanup:function(p){var j=H.jobs[p.job];return {cleaned:j?cleanupJob(j):true};},
        cleanupSessions:function(){var clean=true;for(var key in H.jobs)if(H.jobs.hasOwnProperty(key))if(!cleanupJob(H.jobs[key]))clean=false;return {cleaned:clean};}
    };
    H.dispatch=function(method,json){
        try{if(!methods[method])error('METHOD','Operasi Premiere tidak dikenal.');var out=methods[method](JSON.parse(json));out=out||{};out.ok=true;return JSON.stringify(out);}
        catch(e){return JSON.stringify({ok:false,code:e.code||'HOST',error:e.code?String(e.message):'Premiere gagal menjalankan operasi '+method+'. Periksa media/preset; restart Premiere jika berulang.'});}
    };
})($._autoSubMRH11);
