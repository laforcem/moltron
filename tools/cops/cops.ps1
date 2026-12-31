# A .cmd launcher would mangle nested quotes, so PowerShell gets its own.
if ($MyInvocation.ExpectingInput) { $input | node "$PSScriptRoot/cops.mjs" @args }
else { node "$PSScriptRoot/cops.mjs" @args }
exit $LASTEXITCODE
