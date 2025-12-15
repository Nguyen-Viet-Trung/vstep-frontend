import React, { useEffect } from 'react'
import {
  Box,
  Paper,
  Button,
  Typography,
  Modal,
  Stack,
  IconButton,
  Chip,
  Container,
  Tooltip,
} from '@mui/material'
import { styled } from '@mui/material/styles'

// Hooks
import formatTime from '../utils/formatTime.js'
import useTheme from '../hooks/useTheme'
import useLanguage from '../hooks/useLanguage'
import useAudioRecorder from '../hooks/useAudioRecorder'
import useSkipPreparation from '../hooks/useSkipPreparation'
import useWaveformRecorder from '../hooks/useWaveformRecorder'

// Icons
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted'
import SchoolIcon from '@mui/icons-material/School'
import EditIcon from '@mui/icons-material/Edit'
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder'
import MicIcon from '@mui/icons-material/Mic'
import StopIcon from '@mui/icons-material/Stop'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import PauseIcon from '@mui/icons-material/Pause'
import ReplayIcon from '@mui/icons-material/Replay'
import ErrorIcon from '@mui/icons-material/Error'
import DarkModeIcon from '@mui/icons-material/DarkMode'
import SunnyIcon from '@mui/icons-material/Sunny'
import LanguageIcon from '@mui/icons-material/Language'

const WaveBar = styled('div')({
  width: '4px',
  borderRadius: '2px',
  transition: 'height 0.05s ease-out',
})
export const SpeakingRecorder = () => {
  const { theme, isDarkMode, toggleTheme } = useTheme()
  const { language, t, toggleLanguage } = useLanguage()

  const {
    waveform,
    start: startWaveform,
    stop: stopWaveform,
  } = useWaveformRecorder()

  const {
    phase,
    preparationTime,
    recordingTime,
    currentTime,
    showMicError,
    audioURL,
    isPlaying,
    transcription,
    audioRef,
    startPreparation,
    stopRecording,
    togglePlayback,
    reRecord,
    setShowMicError,
    setIsPlaying,
    timerRef,
    streamRef,
    setPhase,
    setCurrentTime,
    startRecording,
  } = useAudioRecorder({ language })

  const { skipPreparation } = useSkipPreparation({
    phase,
    timerRef,
    startRecording,
    setPhase,
    setCurrentTime,
  })

  useEffect(() => {
    if (phase === 'recording' && streamRef.current) {
      startWaveform(streamRef.current)
    }
    if (phase !== 'recording') {
      stopWaveform()
    }
  }, [phase])

  const actionButtonStyle = {
    backgroundColor: theme.warning,
    color: '#000',
    fontWeight: 600,
    padding: '12px 32px',
    borderRadius: '8px',
    textTransform: 'none',
    fontSize: '1rem',
    boxShadow: 'none',
    '&:hover': {
      backgroundColor: isDarkMode ? '#ffb74d' : '#ffb300',
      boxShadow: `0 4px 12px ${theme.warning}66`,
    },
  }

  const navButtonStyle = {
    textTransform: 'none',
    borderRadius: '8px',
    padding: '8px 20px',
    border: `1px solid ${theme.border}`,
    color: theme.text.primary,
    backgroundColor: theme.surface,
    '&:hover': {
      backgroundColor: theme.surfaceHover,
      borderColor: theme.text.secondary,
    },
    '&.Mui-disabled': {
      borderColor: theme.border,
      color: theme.text.disabled,
    },
  }

  const renderTopBar = () => (
    <Stack
      direction="row"
      justifyContent="space-between"
      alignItems="center"
      mb={2}
    >
      <Button
        startIcon={<ArrowBackIcon />}
        sx={{ color: theme.text.primary, textTransform: 'none', pl: 0 }}
      >
        Back
      </Button>

      {/* Settings Area: Theme & Language Toggle */}
      <Stack direction="row" spacing={1}>
        <Tooltip title={isDarkMode ? t.lightMode : t.darkMode}>
          <IconButton onClick={toggleTheme} sx={{ color: theme.text.primary }}>
            {isDarkMode ? <SunnyIcon /> : <DarkModeIcon />}
          </IconButton>
        </Tooltip>

        <Tooltip
          title={
            language === 'en' ? 'Chuyển sang Tiếng Việt' : 'Switch to English'
          }
        >
          <Button
            startIcon={<LanguageIcon />}
            onClick={toggleLanguage}
            sx={{
              color: theme.text.primary,
              textTransform: 'none',
              borderColor: theme.border,
              '&:hover': { bgcolor: theme.surfaceHover },
            }}
            variant="outlined"
            size="small"
          >
            {language === 'en' ? 'EN' : 'VI'}
          </Button>
        </Tooltip>
      </Stack>
    </Stack>
  )

  const renderHeader = () => (
    <Stack
      direction="row"
      justifyContent="space-between"
      alignItems="center"
      mb={3}
      flexWrap="wrap"
      gap={2}
    >
      <Typography
        variant="h4"
        sx={{ fontWeight: 700, color: theme.text.primary }}
      >
        {t.title}
      </Typography>

      <Stack direction="row" spacing={1}>
        <Button startIcon={<FormatListBulletedIcon />} sx={navButtonStyle}>
          {t.list}
        </Button>
        <Button disabled sx={navButtonStyle}>
          {t.previous}
        </Button>
        <Button endIcon={<ArrowForwardIcon />} sx={navButtonStyle}>
          {t.next}
        </Button>
      </Stack>
    </Stack>
  )

  const renderTopicCard = () => (
    <Box sx={{ mb: 4 }}>
      {/* Card Header Info */}
      <Stack direction="row" alignItems="flex-start" spacing={2} sx={{ mb: 2 }}>
        <Box
          sx={{
            width: 48,
            height: 48,
            bgcolor: '#8B5CF6', // Giữ màu brand tím
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            flexShrink: 0,
          }}
        >
          <SchoolIcon />
        </Box>
        <Box sx={{ flex: 1 }}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
          >
            <Typography
              variant="h6"
              fontWeight={700}
              color={theme.text.primary}
            >
              SP20001
            </Typography>
            <Stack direction="row" spacing={1}>
              <IconButton size="small" sx={{ color: theme.primary }}>
                <EditIcon fontSize="small" />
              </IconButton>
              <Chip
                label="Trending"
                size="small"
                sx={{
                  bgcolor: '#EC4899',
                  color: '#fff',
                  fontWeight: 600,
                  height: 24,
                }}
              />
              <IconButton size="small" sx={{ color: theme.text.secondary }}>
                <BookmarkBorderIcon fontSize="small" />
              </IconButton>
            </Stack>
          </Stack>
          <Typography
            variant="body2"
            color={theme.text.secondary}
            sx={{ mt: 0.5 }}
          >
            {t.taskInstruction}
          </Typography>
        </Box>
      </Stack>

      <Paper
        elevation={0}
        sx={{
          bgcolor: isDarkMode ? theme.surfaceHover : '#F3F4F6',
          p: 3,
          borderRadius: 2,
          border: `1px solid ${theme.border}`,
        }}
      >
        <Typography
          variant="subtitle1"
          fontWeight={700}
          sx={{ mb: 2, color: theme.text.primary }}
        >
          {t.topicQuestion}
        </Typography>

        <Typography
          variant="body2"
          sx={{ mb: 1, fontStyle: 'italic', color: theme.text.secondary }}
        >
          {t.youShouldSay}
        </Typography>
        <Box
          component="ul"
          sx={{ m: 0, pl: 2.5, mb: 2, color: theme.text.primary }}
        >
          <Typography component="li" variant="body2">
           {t.point1}
          </Typography>
          <Typography component="li" variant="body2">
           {t.point2}
          </Typography>
          <Typography component="li" variant="body2">
           {t.point3}
          </Typography>
        </Box>
        <Typography variant="body2" color={theme.text.primary}>
          {t.pointExplain}
        </Typography>
      </Paper>
    </Box>
  )

  const renderWaveform = () => (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        height: 80,
        gap: '2px',
        mb: 2,
        px: 4,
      }}
    >
      {waveform.map((v, i) => {
        const height = Math.max(10, v * 100)
        return (
          <WaveBar
            key={i}
            style={{
              height: `${height}%`,
              backgroundColor: phase === 'recording' ? theme.error : '#8B5CF6',
              flex: 1,
              maxWidth: '6px',
            }}
          />
        )
      })}
    </Box>
  )

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: theme.background, 
        color: theme.text.primary,
        transition: 'background-color 0.3s, color 0.3s',
        pb: 8,
      }}
    >
      <Container maxWidth="md" sx={{ pt: 2 }}>
        {renderTopBar()}
        {renderHeader()}

        <Paper
          elevation={0}
          sx={{
            p: 0,
            borderRadius: 4,
            bgcolor: theme.surface,
            border: `1px solid ${theme.border}`,
            overflow: 'hidden',
            boxShadow: theme.shadow,
          }}
        >
          <Box sx={{ p: 4 }}>
            {renderTopicCard()}

            <Box
              sx={{
                mt: 6,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 120,
              }}
            >
              {phase === 'idle' && (
                <Button sx={actionButtonStyle} onClick={startPreparation}>
                  {t.startRecording}
                </Button>
              )}

              {phase === 'preparing' && (
                <>
                  <Box
                    sx={{ position: 'relative', display: 'inline-flex', mb: 2 }}
                  >
                    <IconButton
                      onClick={skipPreparation}
                      sx={{
                        width: 72,
                        height: 72,
                        bgcolor: theme.warning,
                        color: '#000',
                        '&:hover': {
                          bgcolor: isDarkMode ? '#ffa726' : '#ffb74d',
                        },
                        boxShadow: `0 0 20px ${theme.warning}66`,
                      }}
                    >
                      <MicIcon fontSize="large" />
                    </IconButton>
                  </Box>
                  <Typography
                    variant="h6"
                    color={theme.warning}
                    sx={{ fontWeight: 'bold' }}
                  >
                    {formatTime(currentTime)}
                  </Typography>
                  <Typography
                    variant="body2"
                    color={theme.text.secondary}
                    sx={{ mt: 1 }}
                  >
                    {t.preparing}{' '}
                    <span
                      style={{ textDecoration: 'underline', cursor: 'pointer' }}
                      onClick={skipPreparation}
                    >
                      {t.skipPreparation}
                    </span>
                  </Typography>
                </>
              )}

              {phase === 'recording' && (
                <Box sx={{ width: '100%', textAlign: 'center' }}>
                  <Typography
                    variant="h6"
                    color={theme.error}
                    sx={{ mb: 2, fontWeight: 'bold', fontFamily: 'monospace' }}
                  >
                    {t.recording}: {formatTime(currentTime)} /{' '}
                    {formatTime(recordingTime)}
                  </Typography>
                  {renderWaveform()}
                  <Button
                    variant="outlined"
                    startIcon={<StopIcon />}
                    onClick={stopRecording}
                    sx={{
                      mt: 2,
                      borderColor: theme.error,
                      color: theme.error,
                      '&:hover': {
                        bgcolor: `${theme.error}1a`,
                        borderColor: theme.error,
                      },
                    }}
                  >
                    {t.stopRecording}
                  </Button>
                </Box>
              )}

              {phase === 'completed' && (
                <Box sx={{ width: '100%', textAlign: 'center' }}>
                  {transcription ? (
                    <Paper
                      elevation={0}
                      sx={{
                        bgcolor: isDarkMode ? theme.surfaceHover : '#F9FAFB',
                        p: 3,
                        mb: 3,
                        textAlign: 'left',
                        border: `1px solid ${theme.border}`,
                        borderRadius: 2,
                      }}
                    >
                      <Typography
                        variant="subtitle2"
                        sx={{
                          mb: 1,
                          color: theme.text.secondary,
                          textTransform: 'uppercase',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                        }}
                      >
                        {t.transcription}
                      </Typography>
                      <Typography
                        variant="body1"
                        sx={{ lineHeight: 1.8, color: theme.text.primary }}
                      >
                        {transcription}
                      </Typography>
                    </Paper>
                  ) : (
                    <Typography
                      variant="body2"
                      sx={{
                        mb: 3,
                        color: theme.text.secondary,
                        fontStyle: 'italic',
                      }}
                    >
                      ...
                    </Typography>
                  )}

                  <Stack direction="row" spacing={2} justifyContent="center">
                    <Button
                      variant="contained"
                      startIcon={isPlaying ? <PauseIcon /> : <PlayArrowIcon />}
                      onClick={togglePlayback}
                      sx={{
                        bgcolor: '#8B5CF6', // Brand color
                        color: '#fff',
                        fontWeight: 600,
                        boxShadow: 'none',
                        '&:hover': { bgcolor: '#7C3AED' },
                      }}
                    >
                      {isPlaying ? t.pausePlayback : t.playRecording}
                    </Button>
                    <Button
                      variant="outlined"
                      startIcon={<ReplayIcon />}
                      onClick={reRecord}
                      sx={{
                        borderColor: theme.border,
                        color: theme.text.primary,
                        '&:hover': {
                          borderColor: theme.text.secondary,
                          bgcolor: theme.surfaceHover,
                        },
                      }}
                    >
                      {t.reRecord}
                    </Button>
                  </Stack>
                  {audioURL && (
                    <audio
                      ref={audioRef}
                      src={audioURL}
                      onEnded={() => setIsPlaying(false)}
                      style={{ display: 'none' }}
                    />
                  )}
                </Box>
              )}
            </Box>
          </Box>
        </Paper>

        <Modal open={showMicError} onClose={() => setShowMicError(false)}>
          <Box
            sx={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 400,
              bgcolor: theme.surface,
              color: theme.text.primary,
              boxShadow: 24,
              p: 4,
              borderRadius: 3,
              border: `1px solid ${theme.border}`,
            }}
          >
            <Typography
              variant="h6"
              color={theme.error}
              sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}
            >
              <ErrorIcon /> {t.microphoneError}
            </Typography>
            <Typography sx={{ mb: 3, color: theme.text.secondary }}>
              {t.microphoneErrorMessage}
            </Typography>
            <Button
              variant="contained"
              onClick={() => setShowMicError(false)}
              fullWidth
              sx={{ bgcolor: theme.primary }}
            >
              {t.close}
            </Button>
          </Box>
        </Modal>
      </Container>
    </Box>
  )
}
